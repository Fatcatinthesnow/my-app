import { LEVELS, type LevelProgress } from './arcade/levels'
import type { BattleChoice, SavedBattle } from './cynthia/battle'
import { nextCourseColor, type Course } from './courses'
import { parseMusicLink } from './music/musicLinks'
import {
  DEFAULT_PLAYLIST_NAME,
  MAX_PLAYLISTS,
  newLibrary,
  validatePlaylistName,
  type NamedPlaylist,
  type PlaylistLibrary,
  type RepeatMode,
} from './music/library'
import type { Playlist, PlaylistItem } from './music/playlist'
import { DURATIONS, GAME_MODES, type GameCategory, type MentalMathGame, type PlayedQuestion } from './mentalMath/games'
import { QUESTION_KIND_LABELS } from './mentalMath/questions'
import type { PuzzleProgress } from './quant/puzzles'
import { readExams, type Exam } from './exams'
import { readInterviews, type Interview } from './interview/interviews'
import { readProblems, type SolvedProblem } from './leetcode'
import { readBlocks, type ScheduleBlock } from './schedule'
import { dateKey, readOpportunities, refreshStarters, STARTER_OPPORTUNITIES, type Grouping, type Opportunity } from './quant/internships'
import type { RoadmapChecks } from './quant/roadmap'
import { BOOKS, type Mastery, type TestAttempt } from './lessons/books'
import type { ReviewItem } from './lessons/review'
import type { TestQuestion } from './lessons/tests'
import { validatePlan, type PlanStatus, type PlanTarget, type StudyPlans } from './studyPlan'
import type { RunningTimer, StudySession } from './studySessions'

const COURSES_KEY = 'studyTracker.classes'
const SESSIONS_KEY = 'studyTracker.sessions'
export const RUNNING_TIMER_KEY = 'studyTracker.runningTimer'
/** Where the single playlist was saved before there could be several. */
const PLAYLIST_KEY = 'studyTracker.playlist'
const PLAYLISTS_KEY = 'studyTracker.playlists'
const PLAYLIST_COLLAPSED_KEY = 'studyTracker.playlistCollapsed'
const PUZZLE_PROGRESS_KEY = 'studyTracker.puzzleProgress'
const MENTAL_MATH_GAMES_KEY = 'studyTracker.mentalMathGames'
const MENTAL_MATH_SETTINGS_KEY = 'studyTracker.mentalMathSettings'
const ROADMAP_ATTEMPTS_KEY = 'studyTracker.roadmapAttempts'
const SKILL_MASTERY_KEY = 'studyTracker.skillMastery'
const ROADMAP_CHECKS_KEY = 'studyTracker.roadmapChecks'
const STUDY_PLANS_KEY = 'studyTracker.studyPlans'
const PUZZLE_UNDERSTOOD_AT_KEY = 'studyTracker.puzzleUnderstoodAt'
/** Read by the Solaris Blocker browser extension; see extension/README.md. */
export const PLAN_STATUS_KEY = 'studyTracker.planStatus'
const ARCADE_KEY = 'studyTracker.arcade'
const CYNTHIA_KEY = 'studyTracker.cynthia'
const CYNTHIA_MUSIC_KEY = 'studyTracker.cynthiaMusic'
const INTERNSHIPS_KEY = 'studyTracker.internships'
const INTERNSHIPS_GROUPING_KEY = 'studyTracker.internshipsGrouping'
/** Starter entries already offered, so a removed one doesn't come back. */
const INTERNSHIPS_OFFERED_KEY = 'studyTracker.internshipsOffered'
const LEETCODE_KEY = 'studyTracker.leetcode'
const EXAMS_KEY = 'studyTracker.exams'
const SCHEDULE_KEY = 'studyTracker.schedule'
const INTERVIEWS_KEY = 'studyTracker.interviews'
const REVIEW_ITEMS_KEY = 'studyTracker.reviewItems'
const TOUR_SEEN_KEY = 'studyTracker.tourSeen'
/** Every saved value's key starts with this, which is how backups find them all. */
export const STORAGE_KEY_PREFIX = 'studyTracker.'

/** True on a first visit: nothing saved yet. Check it before anything else loads, since loading can save defaults. */
export function isFirstVisit(): boolean {
  try {
    return !Object.keys(localStorage).some((key) => key.startsWith(STORAGE_KEY_PREFIX))
  } catch {
    return false
  }
}

export function saveTourSeen() {
  writeJson(TOUR_SEEN_KEY, true)
}

export interface AppData {
  courses: Course[]
  sessions: StudySession[]
  runningTimer: RunningTimer | null
}

function readJson(key: string): unknown {
  try {
    const stored = localStorage.getItem(key)
    return stored === null ? null : JSON.parse(stored)
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  try {
    if (value === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, JSON.stringify(value))
    }
  } catch {
    // Storage can be unavailable (e.g. private browsing); the app still works for this visit.
  }
}

function readArray(key: string): unknown[] {
  const stored = readJson(key)
  return Array.isArray(stored) ? stored : []
}

function isCourse(value: unknown): value is Course {
  const course = value as Course
  return (
    typeof course?.id === 'string' &&
    typeof course.code === 'string' &&
    typeof course.name === 'string' &&
    typeof course.color === 'string'
  )
}

/** A saved session or running timer; older saves name the class as text instead of an id. */
interface StoredRecord {
  id?: unknown
  classId?: unknown
  className?: unknown
  startedAt?: unknown
  endedAt?: unknown
}

/**
 * Loads everything the app saved. Sessions saved before classes existed stored the
 * class as typed text (`className`); those get a class created for them.
 */
export function loadAppData(): AppData {
  const courses = readArray(COURSES_KEY).filter(isCourse)

  function classIdFor(record: StoredRecord): string | null {
    if (typeof record.classId === 'string') return record.classId
    if (typeof record.className !== 'string' || !record.className.trim()) return null
    const code = record.className.trim()
    let course = courses.find((existing) => existing.code.toLowerCase() === code.toLowerCase())
    if (!course) {
      course = { id: crypto.randomUUID(), code, name: '', color: nextCourseColor(courses) }
      courses.push(course)
    }
    return course.id
  }

  const sessions: StudySession[] = []
  for (const record of readArray(SESSIONS_KEY) as StoredRecord[]) {
    const { id, startedAt, endedAt } = record ?? {}
    if (typeof id !== 'string' || typeof startedAt !== 'number' || typeof endedAt !== 'number') continue
    const classId = classIdFor(record)
    if (classId) sessions.push({ id, classId, startedAt, endedAt })
  }

  const storedTimer = readJson(RUNNING_TIMER_KEY) as StoredRecord | null
  const timerClassId = typeof storedTimer?.startedAt === 'number' ? classIdFor(storedTimer) : null
  const runningTimer =
    timerClassId && typeof storedTimer?.startedAt === 'number'
      ? { classId: timerClassId, startedAt: storedTimer.startedAt }
      : null

  const courseIds = new Set(courses.map((course) => course.id))
  return {
    courses,
    sessions: sessions.filter((session) => courseIds.has(session.classId)),
    runningTimer: runningTimer && courseIds.has(runningTimer.classId) ? runningTimer : null,
  }
}

export function saveCourses(courses: Course[]) {
  writeJson(COURSES_KEY, courses)
}

export function saveSessions(sessions: StudySession[]) {
  writeJson(SESSIONS_KEY, sessions)
}

export function saveRunningTimer(timer: RunningTimer | null) {
  writeJson(RUNNING_TIMER_KEY, timer)
}

/** Saved as plain links and re-read on load, so a bad saved link can't break the player. */
interface StoredPlaylist {
  id?: string
  name?: string
  items: { id: string; title: string; thumbnailUrl?: string; url: string }[]
  currentId: string | null
}

interface StoredLibrary {
  playlists: StoredPlaylist[]
  activeId: string
  repeat: RepeatMode
}

function readPlaylist(stored: Partial<StoredPlaylist> | null): Playlist {
  const items: PlaylistItem[] = []
  for (const item of Array.isArray(stored?.items) ? stored.items : []) {
    const parsed = typeof item?.url === 'string' ? parseMusicLink(item.url) : null
    if (parsed?.ok && typeof item.id === 'string' && typeof item.title === 'string') {
      const thumbnailUrl =
        typeof item.thumbnailUrl === 'string' && item.thumbnailUrl.startsWith('https://') ? item.thumbnailUrl : undefined
      items.push({ id: item.id, title: item.title, thumbnailUrl, link: parsed.link })
    }
  }
  const savedCurrent = items.find((item) => item.id === stored?.currentId) ?? items[0]
  return { items, currentId: savedCurrent?.id ?? null }
}

/**
 * Loads all playlists. Before there could be several, a single playlist was saved under
 * its own key; that one becomes "My playlist".
 */
export function loadPlaylistLibrary(): PlaylistLibrary {
  const stored = readJson(PLAYLISTS_KEY) as Partial<StoredLibrary> | null
  if (!stored || !Array.isArray(stored.playlists)) {
    return newLibrary(readPlaylist(readJson(PLAYLIST_KEY) as Partial<StoredPlaylist> | null))
  }

  const playlists: NamedPlaylist[] = []
  for (const entry of stored.playlists.slice(0, MAX_PLAYLISTS)) {
    if (typeof entry?.id !== 'string') continue
    const name = typeof entry.name === 'string' && !validatePlaylistName(entry.name) ? entry.name : DEFAULT_PLAYLIST_NAME
    playlists.push({ id: entry.id, name, ...readPlaylist(entry) })
  }
  if (playlists.length === 0) return newLibrary()

  const activeId = (playlists.find((playlist) => playlist.id === stored.activeId) ?? playlists[0]).id
  const repeat = stored.repeat === 'one' || stored.repeat === 'off' ? stored.repeat : 'all'
  return { playlists, activeId, repeat }
}

export function savePlaylistLibrary(library: PlaylistLibrary) {
  const stored: StoredLibrary = {
    playlists: library.playlists.map(({ id, name, items, currentId }) => ({
      id,
      name,
      items: items.map((item) => ({ id: item.id, title: item.title, thumbnailUrl: item.thumbnailUrl, url: item.link.url })),
      currentId,
    })),
    activeId: library.activeId,
    repeat: library.repeat,
  }
  writeJson(PLAYLISTS_KEY, stored)
  // The old single-playlist save has been carried over; drop it.
  writeJson(PLAYLIST_KEY, null)
}

export function loadPlaylistCollapsed(): boolean {
  return readJson(PLAYLIST_COLLAPSED_KEY) === true
}

export function savePlaylistCollapsed(collapsed: boolean) {
  writeJson(PLAYLIST_COLLAPSED_KEY, collapsed)
}

export function loadPuzzleProgress(): PuzzleProgress {
  const stored = readJson(PUZZLE_PROGRESS_KEY)
  const progress: PuzzleProgress = {}
  if (typeof stored !== 'object' || stored === null) return progress
  for (const [id, status] of Object.entries(stored)) {
    if (/^\d+$/.test(id) && (status === 'attempted' || status === 'understood')) progress[Number(id)] = status
  }
  return progress
}

export function savePuzzleProgress(progress: PuzzleProgress) {
  writeJson(PUZZLE_PROGRESS_KEY, progress)
}

function isCategory(value: unknown): value is GameCategory {
  const category = value as GameCategory
  return (
    GAME_MODES.some(({ mode }) => mode === category?.mode) &&
    DURATIONS.some(({ seconds }) => seconds === category.durationSeconds)
  )
}

function isPlayedQuestion(value: unknown): value is PlayedQuestion {
  const question = value as PlayedQuestion
  return (
    typeof question?.prompt === 'string' &&
    typeof question.answerText === 'string' &&
    typeof question.ms === 'number' &&
    typeof question.answered === 'boolean' &&
    question.kind in QUESTION_KIND_LABELS
  )
}

export function loadMentalMathGames(): MentalMathGame[] {
  const games: MentalMathGame[] = []
  for (const stored of readArray(MENTAL_MATH_GAMES_KEY) as Partial<MentalMathGame>[]) {
    const { id, score, playedAt, questions } = stored ?? {}
    if (
      isCategory(stored) &&
      typeof id === 'string' &&
      typeof score === 'number' &&
      typeof playedAt === 'number' &&
      Array.isArray(questions)
    ) {
      const { mode, durationSeconds } = stored
      games.push({ id, mode, durationSeconds, score, playedAt, questions: questions.filter(isPlayedQuestion) })
    }
  }
  return games
}

export function saveMentalMathGames(games: MentalMathGame[]) {
  writeJson(MENTAL_MATH_GAMES_KEY, games)
}

/** The mode and length picked last time, so the setup screen opens on them. */
export function loadMentalMathSettings(): GameCategory {
  const stored = readJson(MENTAL_MATH_SETTINGS_KEY)
  return isCategory(stored) ? { mode: stored.mode, durationSeconds: stored.durationSeconds } : { mode: 'zetamac', durationSeconds: 120 }
}

export function saveMentalMathSettings(settings: GameCategory) {
  writeJson(MENTAL_MATH_SETTINGS_KEY, settings)
}

/** Every finished skip test, passed or not; a level is skipped if any attempt passed. */
export function loadTestAttempts(): TestAttempt[] {
  return (readArray(ROADMAP_ATTEMPTS_KEY) as Partial<TestAttempt>[]).filter(
    (attempt): attempt is TestAttempt =>
      BOOKS.some((book) => book.id === attempt?.trackId) &&
      typeof attempt.level === 'number' &&
      typeof attempt.score === 'number' &&
      typeof attempt.total === 'number' &&
      typeof attempt.finishedAt === 'number',
  )
}

export function saveTestAttempts(attempts: TestAttempt[]) {
  writeJson(ROADMAP_ATTEMPTS_KEY, attempts)
}

function isTestQuestion(value: unknown): value is TestQuestion {
  const question = value as TestQuestion | null
  if (typeof question?.topic !== 'string' || typeof question.prompt !== 'string' || typeof question.explanation !== 'string') {
    return false
  }
  if (question.kind === 'number') return typeof question.answer?.num === 'number' && typeof question.answer.den === 'number'
  return (
    question.kind === 'choice' &&
    Array.isArray(question.choices) &&
    question.choices.every((choice) => typeof choice === 'string') &&
    typeof question.correctIndex === 'number'
  )
}

/** Missed questions waiting to be asked again. */
export function loadReviewItems(): ReviewItem[] {
  return (readArray(REVIEW_ITEMS_KEY) as Partial<ReviewItem>[]).filter(
    (item): item is ReviewItem =>
      isTestQuestion(item?.question) && typeof item.dueAt === 'number' && typeof item.timesRight === 'number',
  )
}

export function saveReviewItems(items: ReviewItem[]) {
  writeJson(REVIEW_ITEMS_KEY, items)
}

/** Mastery points per skill, kept only for numbers from 0 to 100. */
export function loadSkillMastery(): Mastery {
  const stored = readJson(SKILL_MASTERY_KEY)
  const mastery: Mastery = {}
  if (typeof stored !== 'object' || stored === null) return mastery
  for (const [skillId, points] of Object.entries(stored)) {
    if (typeof points === 'number' && points >= 0 && points <= 100) mastery[skillId] = points
  }
  return mastery
}

export function saveSkillMastery(mastery: Mastery) {
  writeJson(SKILL_MASTERY_KEY, mastery)
}

/** The roadmap goals ticked by hand, kept only for ids saved as true. */
export function loadRoadmapChecks(): RoadmapChecks {
  const stored = readJson(ROADMAP_CHECKS_KEY)
  const checks: RoadmapChecks = {}
  if (typeof stored !== 'object' || stored === null) return checks
  for (const [id, checked] of Object.entries(stored)) {
    if (checked === true) checks[id] = true
  }
  return checks
}

export function saveRoadmapChecks(checks: RoadmapChecks) {
  writeJson(ROADMAP_CHECKS_KEY, checks)
}

function isPlanTarget(value: unknown): value is PlanTarget {
  const target = value as PlanTarget
  if (target?.kind === 'class') return typeof target.classId === 'string' && typeof target.minutes === 'number'
  if (target?.kind === 'mental-math') return typeof target.games === 'number'
  if (target?.kind === 'brainteasers') return typeof target.count === 'number'
  return false
}

/** A saved plan, or null if it isn't one (or has a target out of range). */
function readPlan(value: unknown): PlanTarget[] | null {
  if (!Array.isArray(value) || !value.every(isPlanTarget)) return null
  return validatePlan(value) === null ? value : null
}

export function loadStudyPlans(): StudyPlans {
  const stored = readJson(STUDY_PLANS_KEY) as Partial<StudyPlans> | null
  const days: StudyPlans['days'] = {}
  for (const [day, plan] of Object.entries(stored?.days ?? {})) {
    const targets = readPlan(plan)
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && targets) days[day] = targets
  }
  return { defaultPlan: readPlan(stored?.defaultPlan) ?? [], days }
}

export function saveStudyPlans(plans: StudyPlans) {
  writeJson(STUDY_PLANS_KEY, plans)
}

/** When each brainteaser was last marked Understood, so the plan can count today's. */
export function loadPuzzleUnderstoodAt(): Record<number, number> {
  const stored = readJson(PUZZLE_UNDERSTOOD_AT_KEY)
  const times: Record<number, number> = {}
  if (typeof stored !== 'object' || stored === null) return times
  for (const [id, time] of Object.entries(stored)) {
    if (/^\d+$/.test(id) && typeof time === 'number') times[Number(id)] = time
  }
  return times
}

/** Notes (or forgets) when a puzzle was marked Understood, saved at once so today's plan counts it. */
export function recordUnderstoodAt(id: number, understood: boolean) {
  const times = loadPuzzleUnderstoodAt()
  if (understood) {
    times[id] = Date.now()
  } else {
    delete times[id]
  }
  writeJson(PUZZLE_UNDERSTOOD_AT_KEY, times)
}

export function savePlanStatus(status: PlanStatus) {
  writeJson(PLAN_STATUS_KEY, status)
}

export interface ArcadeData {
  /** Study sessions that end after this time earn play time; set the first time the app opens. */
  earnedSince: number
  spentMs: number
  levels: Record<string, LevelProgress>
}

function readLevelProgress(stored: unknown): LevelProgress | null {
  const progress = stored as Partial<LevelProgress> | null
  if (
    typeof progress?.attempts !== 'number' ||
    typeof progress.bestPercent !== 'number' ||
    typeof progress.completed !== 'boolean'
  ) {
    return null
  }
  return { attempts: progress.attempts, bestPercent: progress.bestPercent, completed: progress.completed }
}

/** Starts the play-time clock (at zero) the first time it's called, so only study from then on counts. */
export function loadArcadeData(): ArcadeData {
  const stored = readJson(ARCADE_KEY) as Partial<ArcadeData> | null
  const levels: Record<string, LevelProgress> = {}
  for (const { id } of LEVELS) {
    const progress = readLevelProgress(stored?.levels?.[id])
    if (progress) levels[id] = progress
  }
  const data: ArcadeData = {
    earnedSince: typeof stored?.earnedSince === 'number' ? stored.earnedSince : Date.now(),
    spentMs: typeof stored?.spentMs === 'number' && stored.spentMs >= 0 ? stored.spentMs : 0,
    levels,
  }
  if (stored?.earnedSince !== data.earnedSince) saveArcadeData(data)
  return data
}

export function saveArcadeData(data: ArcadeData) {
  writeJson(ARCADE_KEY, data)
}

export type CynthiaResult = 'win' | 'loss'

/** The day's one battle against Cynthia; `result` stays null until someone wins. */
export interface CynthiaBattleRecord {
  day: string
  battle: SavedBattle
  result: CynthiaResult | null
}

export interface CynthiaHistoryEntry {
  day: string
  result: CynthiaResult | 'unfinished'
  team: string[]
}

export interface CynthiaData {
  current: CynthiaBattleRecord | null
  history: CynthiaHistoryEntry[]
}

function isBattleChoice(value: unknown): value is BattleChoice {
  const choice = value as BattleChoice
  return (choice?.side === 'p1' || choice?.side === 'p2') && typeof choice.choice === 'string'
}

function readCynthiaBattle(value: unknown): CynthiaBattleRecord | null {
  const record = value as Partial<CynthiaBattleRecord> | null
  const battle = record?.battle
  if (
    typeof record?.day !== 'string' ||
    typeof battle?.seed !== 'string' ||
    !Array.isArray(battle.team) ||
    !Array.isArray(battle.choices) ||
    !battle.choices.every(isBattleChoice)
  ) {
    return null
  }
  const result = record.result === 'win' || record.result === 'loss' ? record.result : null
  return { day: record.day, battle: { seed: battle.seed, team: battle.team, choices: battle.choices }, result }
}

export function loadCynthiaData(): CynthiaData {
  const stored = readJson(CYNTHIA_KEY) as Partial<CynthiaData> | null
  const history = (Array.isArray(stored?.history) ? stored.history : []).filter(
    (entry): entry is CynthiaHistoryEntry =>
      typeof entry?.day === 'string' &&
      (entry.result === 'win' || entry.result === 'loss' || entry.result === 'unfinished') &&
      Array.isArray(entry.team),
  )
  return { current: readCynthiaBattle(stored?.current), history }
}

export function saveCynthiaData(data: CynthiaData) {
  writeJson(CYNTHIA_KEY, data)
}

/** Whether Cynthia's battle theme plays; on unless turned off. */
export function loadCynthiaMusicOn(): boolean {
  return readJson(CYNTHIA_MUSIC_KEY) !== false
}

export function saveCynthiaMusicOn(on: boolean) {
  writeJson(CYNTHIA_MUSIC_KEY, on)
}

/**
 * The internship tracker's entries: the researched starter list until anything is saved, kept up
 * to date with later fixes and additions to it (see refreshStarters).
 */
export function loadOpportunities(): Opportunity[] {
  const storedOffered = readJson(INTERNSHIPS_OFFERED_KEY)
  const offeredIds = Array.isArray(storedOffered) ? storedOffered.filter((id) => typeof id === 'string') : null
  const opportunities = refreshStarters(readOpportunities(readJson(INTERNSHIPS_KEY)), offeredIds, dateKey(new Date()))
  // Saved together, so loading again (React does it twice in development) adds nothing twice.
  writeJson(INTERNSHIPS_KEY, opportunities)
  writeJson(INTERNSHIPS_OFFERED_KEY, STARTER_OPPORTUNITIES.map((entry) => entry.id))
  return opportunities
}

export function saveOpportunities(opportunities: Opportunity[]) {
  writeJson(INTERNSHIPS_KEY, opportunities)
}

export function loadInternshipGrouping(): Grouping {
  const stored = readJson(INTERNSHIPS_GROUPING_KEY)
  return stored === 'firm' || stored === 'status' || stored === 'updated' ? stored : 'deadline'
}

export function saveInternshipGrouping(grouping: Grouping) {
  writeJson(INTERNSHIPS_GROUPING_KEY, grouping)
}

export function loadSolvedProblems(): SolvedProblem[] {
  return readProblems(readJson(LEETCODE_KEY))
}

export function saveSolvedProblems(problems: SolvedProblem[]) {
  writeJson(LEETCODE_KEY, problems)
}

export function loadExams(): Exam[] {
  return readExams(readJson(EXAMS_KEY))
}

export function saveExams(exams: Exam[]) {
  writeJson(EXAMS_KEY, exams)
}

export function loadScheduleBlocks(): ScheduleBlock[] {
  return readBlocks(readJson(SCHEDULE_KEY))
}

export function saveScheduleBlocks(blocks: ScheduleBlock[]) {
  writeJson(SCHEDULE_KEY, blocks)
}

export function loadInterviews(): Interview[] {
  return readInterviews(readJson(INTERVIEWS_KEY))
}

export function saveInterviews(interviews: Interview[]) {
  writeJson(INTERVIEWS_KEY, interviews)
}
