import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { playTimeLeftMs } from './arcade/playTime'
import { AppLogo } from './components/AppLogo'
import { AppNav } from './components/AppNav'
import { ClassTotals } from './components/ClassTotals'
import { DataBackup } from './components/DataBackup'
import { ExamCountdown } from './components/ExamCountdown'
import { PlanCard } from './components/PlanCard'
import { PlaylistCard } from './components/PlaylistCard'
import { SessionList } from './components/SessionList'
import { StreaksPanel, TodayPanel } from './components/SidePanels'
import { StudyTimer } from './components/StudyTimer'
import { ThemeToggle } from './components/ThemeToggle'
import { Tour } from './components/Tour'
import type { Course, CourseInput } from './courses'
import type { Exam, ExamInput } from './exams'
import type { ScheduleBlock } from './schedule'
import { ArcadeScreen } from './screens/ArcadeScreen'
import { BrainteasersScreen } from './screens/BrainteasersScreen'
import { ClassesScreen } from './screens/ClassesScreen'
import { InternshipsScreen } from './screens/InternshipsScreen'
import { InterviewScreen } from './screens/InterviewScreen'
import { LeetCodeScreen } from './screens/LeetCodeScreen'
import { LessonsScreen } from './screens/LessonsScreen'
import { MentalMathScreen } from './screens/MentalMathScreen'
import { RoadmapScreen } from './screens/RoadmapScreen'
import { ScheduleScreen } from './screens/ScheduleScreen'
import { OverviewScreen } from './screens/OverviewScreen'
import {
  isFirstVisit,
  loadAppData,
  loadArcadeData,
  loadExams,
  loadMentalMathGames,
  loadPuzzleUnderstoodAt,
  loadScheduleBlocks,
  loadStudyPlans,
  PLAN_STATUS_KEY,
  saveArcadeData,
  saveCourses,
  saveExams,
  savePlanStatus,
  saveScheduleBlocks,
  saveRunningTimer,
  saveSessions,
  saveStudyPlans,
  saveTourSeen,
  type ArcadeData,
} from './storage'
import { planStatus, type StudyPlans } from './studyPlan'
import { formatDuration, totalsByClass, type RunningTimer, type StudySession } from './studySessions'
import { applyThemePreference, loadThemePreference, type ThemePreference } from './theme'
import { useScreen } from './useScreen'
import { useWideScreen } from './useWideScreen'

// The battle simulator is large, so it only loads when the Cynthia tab is opened.
const CynthiaScreen = lazy(() => import('./screens/CynthiaScreen'))

const MIN_SESSION_MS = 60 * 1000

export default function App() {
  // First, because the loads below can save defaults, and then the visit wouldn't look like a first one.
  const [tourOpen, setTourOpen] = useState(isFirstVisit)
  const [initialData] = useState(loadAppData)
  const [courses, setCourses] = useState<Course[]>(initialData.courses)
  const [sessions, setSessions] = useState<StudySession[]>(initialData.sessions)
  const [runningTimer, setRunningTimer] = useState<RunningTimer | null>(initialData.runningTimer)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  // Off after a reload even if the timer is running: browsers only allow sound after a click.
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [themePreference, setThemePreference] = useState<ThemePreference>(loadThemePreference)
  // Loaded on every visit, not just the Arcade's, so study time counts from the first time the app opens.
  const [arcade, setArcade] = useState<ArcadeData>(loadArcadeData)
  const [plans, setPlans] = useState<StudyPlans>(loadStudyPlans)
  const [exams, setExams] = useState<Exam[]>(loadExams)
  // Kept here, not on the Schedule screen, so checking a block off updates the blocker's status at once.
  const [scheduleBlocks, setScheduleBlocks] = useState<ScheduleBlock[]>(loadScheduleBlocks)
  const { screen, puzzleId, lesson } = useScreen()
  const wideScreen = useWideScreen()

  useEffect(() => saveCourses(courses), [courses])
  useEffect(() => saveSessions(sessions), [sessions])
  useEffect(() => saveRunningTimer(runningTimer), [runningTimer])
  useEffect(() => applyThemePreference(themePreference), [themePreference])
  useEffect(() => saveArcadeData(arcade), [arcade])
  useEffect(() => saveStudyPlans(plans), [plans])
  useEffect(() => saveExams(exams), [exams])
  useEffect(() => saveScheduleBlocks(scheduleBlocks), [scheduleBlocks])

  // Keeps today's plan status saved for the Solaris Blocker extension, which reads it from this page.
  // Rechecked on every screen change and twice a minute, since games and puzzles are saved by other tabs.
  useEffect(() => {
    function publishStatus() {
      const activity = {
        sessions,
        runningTimer,
        games: loadMentalMathGames(),
        understoodAt: loadPuzzleUnderstoodAt(),
        now: Date.now(),
      }
      savePlanStatus(planStatus(plans, courses, activity, scheduleBlocks))
      window.dispatchEvent(new Event(PLAN_STATUS_KEY))
    }
    publishStatus()
    const intervalId = setInterval(publishStatus, 30000)
    return () => clearInterval(intervalId)
  }, [plans, courses, sessions, runningTimer, scheduleBlocks, screen])

  const coursesById = useMemo(() => new Map(courses.map((course) => [course.id, course])), [courses])
  const totals = useMemo(() => totalsByClass(sessions), [sessions])
  const lastUsedClassId = useMemo(() => {
    const newest = [...sessions].sort((a, b) => b.startedAt - a.startedAt)[0]
    return newest?.classId ?? null
  }, [sessions])

  function startTimer(classId: string) {
    setRunningTimer({ classId, startedAt: Date.now() })
    setMusicPlaying(true)
    setStatusMessage(null)
  }

  function stopTimer() {
    if (!runningTimer) return
    const endedAt = Date.now()
    const durationMs = endedAt - runningTimer.startedAt
    if (durationMs < MIN_SESSION_MS) {
      setStatusMessage('Sessions under a minute aren’t saved.')
    } else {
      setSessions((current) => [...current, { id: crypto.randomUUID(), ...runningTimer, endedAt }])
      const code = coursesById.get(runningTimer.classId)?.code ?? 'your class'
      setStatusMessage(`Saved ${formatDuration(durationMs)} of ${code}.`)
    }
    setRunningTimer(null)
    setMusicPlaying(false)
  }

  const pauseStudyMusic = useCallback(() => setMusicPlaying(false), [])

  function spendPlayTime(ms: number) {
    setArcade((current) => ({ ...current, spentMs: current.spentMs + ms }))
  }

  function recordAttempt(levelId: string, percent: number, completed: boolean) {
    setArcade((current) => {
      const saved = current.levels[levelId] ?? { attempts: 0, bestPercent: 0, completed: false }
      const updated = {
        attempts: saved.attempts + 1,
        bestPercent: Math.max(saved.bestPercent, percent),
        completed: saved.completed || completed,
      }
      return { ...current, levels: { ...current.levels, [levelId]: updated } }
    })
  }

  function toggleScheduleBlock(id: string) {
    setScheduleBlocks((current) => current.map((block) => (block.id === id ? { ...block, done: !block.done } : block)))
  }

  function deleteSession(id: string) {
    setSessions((current) => current.filter((session) => session.id !== id))
  }

  function addCourse(input: CourseInput) {
    setCourses((current) => [...current, { id: crypto.randomUUID(), ...input }])
  }

  function updateCourse(id: string, input: CourseInput) {
    setCourses((current) => current.map((course) => (course.id === id ? { ...course, ...input } : course)))
  }

  function removeCourse(id: string) {
    setCourses((current) => current.filter((course) => course.id !== id))
    setSessions((current) => current.filter((session) => session.classId !== id))
    setExams((current) => current.filter((exam) => exam.classId !== id))
  }

  function addExam(classId: string, input: ExamInput) {
    setExams((current) => [...current, { id: crypto.randomUUID(), classId, ...input }])
  }

  function removeExam(id: string) {
    setExams((current) => current.filter((exam) => exam.id !== id))
  }

  return (
    <div className="app-shell">
      {tourOpen && (
        <Tour
          onClose={() => {
            saveTourSeen()
            setTourOpen(false)
          }}
        />
      )}
      {wideScreen && (
        <TodayPanel
          courses={courses}
          sessions={sessions}
          runningTimer={runningTimer}
          plans={plans}
          blocks={scheduleBlocks}
          onToggleBlock={toggleScheduleBlock}
        />
      )}
      <div className="app">
        <header className="app-header">
          <h1 className="app-title">
            <span className="app-name">Solaris</span>
            <AppLogo />
          </h1>
          <div className="app-header-actions">
            <button
              type="button"
              className="icon-button header-icon-button"
              aria-label="Take the tour"
              title="Take the tour"
              onClick={() => setTourOpen(true)}
            >
              ?
            </button>
            <DataBackup onRestored={() => window.location.reload()} />
            <ThemeToggle preference={themePreference} onChange={setThemePreference} />
          </div>
          <AppNav current={screen} />
        </header>
        <main className="app-main">
          {/*
            Each slot below stays in the same position whatever the screen, so React never
            moves or remounts the playlist, and the music keeps playing across screens.
          */}
          {screen === 'classes' && (
            <ClassesScreen
              courses={courses}
              sessions={sessions}
              runningClassId={runningTimer?.classId ?? null}
              exams={exams}
              onAddExam={addExam}
              onRemoveExam={removeExam}
              onAdd={addCourse}
              onUpdate={updateCourse}
              onRemove={removeCourse}
            />
          )}
          {screen === 'timer' && (
            <StudyTimer
              courses={courses}
              defaultClassId={lastUsedClassId}
              runningTimer={runningTimer}
              statusMessage={statusMessage}
              onStart={startTimer}
              onStop={stopTimer}
            />
          )}
          {screen === 'timer' && (
            <PlanCard
              courses={courses}
              sessions={sessions}
              runningTimer={runningTimer}
              plans={plans}
              onPlansChange={setPlans}
            />
          )}
          {screen === 'timer' && <ExamCountdown exams={exams} coursesById={coursesById} sessions={sessions} />}
          {screen === 'schedule' && <ScheduleScreen courses={courses} blocks={scheduleBlocks} onBlocksChange={setScheduleBlocks} />}
          {screen === 'overview' && <OverviewScreen sessions={sessions} coursesById={coursesById} exams={exams} />}
          {screen === 'leetcode' && <LeetCodeScreen />}
          {screen === 'interview' && <InterviewScreen />}
          {screen === 'roadmap' && <RoadmapScreen />}
          {screen === 'brainteasers' && <BrainteasersScreen puzzleId={puzzleId} />}
          {screen === 'lessons' && <LessonsScreen lesson={lesson} />}
          {screen === 'mental-math' && <MentalMathScreen />}
          {screen === 'internships' && <InternshipsScreen />}
          {screen === 'cynthia' && (
            <Suspense fallback={<p className="card empty">Loading Cynthia’s battle…</p>}>
              <CynthiaScreen onBattleMusic={pauseStudyMusic} />
            </Suspense>
          )}
          {screen === 'dash' && (
            <ArcadeScreen
              timeLeftMs={playTimeLeftMs(sessions, arcade.earnedSince, arcade.spentMs)}
              progress={arcade.levels}
              onSpend={spendPlayTime}
              onAttemptEnd={recordAttempt}
            />
          )}
          <PlaylistCard
            playing={musicPlaying}
            onPlayingChange={setMusicPlaying}
            timerRunning={runningTimer !== null}
            showEditor={screen === 'timer'}
          />
          {screen === 'timer' && (
            <div className="columns">
              <ClassTotals totals={totals} coursesById={coursesById} />
              <SessionList sessions={sessions} coursesById={coursesById} onDelete={deleteSession} />
            </div>
          )}
        </main>
      </div>
      {wideScreen && (
        <StreaksPanel sessions={sessions} runningTimer={runningTimer} exams={exams} coursesById={coursesById} />
      )}
    </div>
  )
}
