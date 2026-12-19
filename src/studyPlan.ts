import type { Course } from './courses'
import type { MentalMathGame } from './mentalMath/games'
import { periodRange } from './periods'
import {
  blockLabel,
  blocksForDay,
  missedBlocks,
  upcomingDeadlines,
  type BlockDeadline,
  type ScheduleBlock,
} from './schedule'
import { sessionsInRange, sessionMs, type RunningTimer, type StudySession } from './studySessions'
import { SCREEN_LINKS } from './useScreen'

/** One thing to get done in a day. */
export type PlanTarget =
  | { kind: 'class'; classId: string; minutes: number }
  | { kind: 'mental-math'; games: number }
  | { kind: 'brainteasers'; count: number }

/** A default plan that repeats every day, plus any days whose plan was changed just for that day. */
export interface StudyPlans {
  defaultPlan: PlanTarget[]
  /** Keyed by `dayKey`. */
  days: Record<string, PlanTarget[]>
}

/** What counts toward today's plan. */
export interface PlanActivity {
  sessions: StudySession[]
  runningTimer: RunningTimer | null
  games: MentalMathGame[]
  /** When each brainteaser was last marked Understood, by puzzle id. */
  understoodAt: Record<number, number>
  now: number
}

export interface TargetProgress {
  label: string
  current: number
  goal: number
  unit: string
  done: boolean
  link: string
}

/** Today's plan as the blocker extension sees it. */
export interface PlanStatus {
  day: string
  hasPlan: boolean
  /** Whether a plan repeats every day, so tomorrow is blocked too until Solaris says otherwise. */
  hasDailyPlan: boolean
  done: boolean
  /** What's left, e.g. "CS 124: 35 min left" or a missed schedule block to check off. */
  remaining: string[]
  /** Unchecked schedule blocks still ahead today; the blocker starts blocking when each one ends. */
  deadlines: BlockDeadline[]
  updatedAt: number
}

export const EMPTY_PLANS: StudyPlans = { defaultPlan: [], days: {} }

export const LIMITS = {
  minutes: { min: 5, max: 720 },
  games: { min: 1, max: 20 },
  count: { min: 1, max: 20 },
}

/** The local date, e.g. "2026-10-14", so a plan changes at midnight where you are. */
export function dayKey(time: number): string {
  const date = new Date(time)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** The day `days` after (or before, if negative) a "YYYY-MM-DD" day. */
export function shiftDay(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number)
  return dayKey(new Date(year, month - 1, date + days).getTime())
}

export interface Streaks {
  /** Days in a row with activity, up to today, or up to yesterday while today has none yet. */
  current: number
  best: number
}

/** The current and longest runs of consecutive days in `days` ("YYYY-MM-DD"). */
export function dayStreaks(days: Set<string>, today: string): Streaks {
  let current = 0
  let day = days.has(today) ? today : shiftDay(today, -1)
  while (days.has(day)) {
    current += 1
    day = shiftDay(day, -1)
  }

  let best = 0
  for (const start of days) {
    // Count only from the first day of each run, so every run is walked once.
    if (days.has(shiftDay(start, -1))) continue
    let length = 0
    while (days.has(shiftDay(start, length))) length += 1
    best = Math.max(best, length)
  }
  return { current, best }
}

/** Whole days from one "YYYY-MM-DD" day to another (negative if the second is earlier). */
export function daysBetween(fromDay: string, toDay: string): number {
  const toUtc = (day: string) => {
    const [year, month, date] = day.split('-').map(Number)
    return Date.UTC(year, month - 1, date)
  }
  return Math.round((toUtc(toDay) - toUtc(fromDay)) / 86_400_000)
}

/** The day's plan, without targets for classes that were removed. */
export function planFor(
  plans: StudyPlans,
  day: string,
  courses: Course[],
): { targets: PlanTarget[]; isCustom: boolean } {
  const custom = plans.days[day]
  const targets = (custom ?? plans.defaultPlan).filter(
    (target) => target.kind !== 'class' || courses.some((course) => course.id === target.classId),
  )
  return { targets, isCustom: custom !== undefined }
}

/** Only today and later are kept, so old days don't pile up. */
function futureDays(days: StudyPlans['days'], today: string): StudyPlans['days'] {
  return Object.fromEntries(Object.entries(days).filter(([day]) => day >= today))
}

export function withDayPlan(plans: StudyPlans, day: string, targets: PlanTarget[]): StudyPlans {
  return { ...plans, days: { ...futureDays(plans.days, day), [day]: targets } }
}

/** Saves a new default; today follows it again instead of any plan set just for today. */
export function withDefaultPlan(plans: StudyPlans, today: string, targets: PlanTarget[]): StudyPlans {
  const days = futureDays(plans.days, today)
  delete days[today]
  return { defaultPlan: targets, days }
}

/** An error to show, or null when every target is in range and nothing appears twice. */
export function validatePlan(targets: PlanTarget[]): string | null {
  const seen = new Set<string>()
  for (const target of targets) {
    const key = target.kind === 'class' ? `class-${target.classId}` : target.kind
    if (seen.has(key)) {
      return target.kind === 'class'
        ? 'Each class can only be in the plan once.'
        : 'Each kind of goal can only be in the plan once.'
    }
    seen.add(key)
    const [value, { min, max }, what] =
      target.kind === 'class'
        ? [target.minutes, LIMITS.minutes, 'Minutes']
        : target.kind === 'mental-math'
          ? [target.games, LIMITS.games, 'Mental math games']
          : [target.count, LIMITS.count, 'Brainteasers']
    if (!Number.isInteger(value) || value < min || value > max) {
      return `${what} must be a whole number from ${min} to ${max}.`
    }
  }
  return null
}

export function targetProgress(target: PlanTarget, courses: Course[], activity: PlanActivity): TargetProgress {
  const today = periodRange('day', 0, activity.now)
  const isToday = (time: number) => time >= today.start && time < today.end

  if (target.kind === 'class') {
    const course = courses.find((option) => option.id === target.classId)
    const savedMs = sessionsInRange(activity.sessions, today)
      .filter((session) => session.classId === target.classId)
      .reduce((total, session) => total + sessionMs(session), 0)
    const timer = activity.runningTimer
    const runningMs = timer?.classId === target.classId && isToday(timer.startedAt) ? activity.now - timer.startedAt : 0
    const minutes = Math.floor((savedMs + runningMs) / 60000)
    return {
      label: course?.code ?? 'Removed class',
      current: Math.min(minutes, target.minutes),
      goal: target.minutes,
      unit: 'min',
      done: minutes >= target.minutes,
      link: SCREEN_LINKS.timer,
    }
  }
  if (target.kind === 'mental-math') {
    const played = activity.games.filter((game) => isToday(game.playedAt)).length
    return {
      label: 'Mental math',
      current: Math.min(played, target.games),
      goal: target.games,
      unit: target.games === 1 ? 'game' : 'games',
      done: played >= target.games,
      link: SCREEN_LINKS['mental-math'],
    }
  }
  const understood = Object.values(activity.understoodAt).filter(isToday).length
  return {
    label: 'Brainteasers',
    current: Math.min(understood, target.count),
    goal: target.count,
    unit: 'understood',
    done: understood >= target.count,
    link: SCREEN_LINKS.brainteasers,
  }
}

function remainingText(progress: TargetProgress): string {
  const left = progress.goal - progress.current
  if (progress.unit === 'min') return `${progress.label}: ${left} min left`
  if (progress.label === 'Mental math') return `${left} mental math ${left === 1 ? 'game' : 'games'} left`
  return `${left} ${left === 1 ? 'brainteaser' : 'brainteasers'} to understand`
}

/** Today's plan goals plus schedule blocks: YouTube stays blocked while a goal is unmet or a block that has ended isn't checked off. */
export function planStatus(
  plans: StudyPlans,
  courses: Course[],
  activity: PlanActivity,
  blocks: ScheduleBlock[],
): PlanStatus {
  const day = dayKey(activity.now)
  const progress = planFor(plans, day, courses).targets.map((target) => targetProgress(target, courses, activity))
  const clock = new Date(activity.now)
  const missed = missedBlocks(blocks, day, clock.getHours() * 60 + clock.getMinutes())
  return {
    day,
    hasPlan: progress.length > 0 || blocksForDay(blocks, day).length > 0,
    hasDailyPlan: plans.defaultPlan.length > 0,
    done: progress.every((target) => target.done) && missed.length === 0,
    remaining: [
      ...progress.filter((target) => !target.done).map(remainingText),
      ...missed.map((block) => `Check off ${blockLabel(block)}`),
    ],
    deadlines: upcomingDeadlines(blocks, day, activity.now),
    updatedAt: activity.now,
  }
}
