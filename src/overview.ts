/** The Overview screen's numbers: a day's, week's, or month's study and prep, compared with the one before. */

import type { Exam } from './exams'
import type { SolvedProblem } from './leetcode'
import type { MentalMathGame } from './mentalMath/games'
import type { DateRange } from './periods'
import { dayKey } from './studyPlan'
import { formatHours, sessionMs, sessionsInRange, type StudySession } from './studySessions'

export interface PeriodData {
  sessions: StudySession[]
  problems: SolvedProblem[]
  games: MentalMathGame[]
  /** When each brainteaser was last marked Understood. */
  understoodAt: Record<number, number>
  exams: Exam[]
}

export interface PeriodSummary {
  studyMs: number
  leetcodeSolved: number
  leetcodeReviews: number
  mentalMathGames: number
  brainteasers: number
}

/** The period's days as "YYYY-MM-DD" bounds (end exclusive), for data saved by day instead of time. */
function dayBounds(range: DateRange) {
  return { first: dayKey(range.start), afterLast: dayKey(range.end) }
}

function inDays(day: string, { first, afterLast }: { first: string; afterLast: string }): boolean {
  return day >= first && day < afterLast
}

function inRange(time: number, range: DateRange): boolean {
  return time >= range.start && time < range.end
}

export function periodSummary(data: PeriodData, range: DateRange): PeriodSummary {
  const days = dayBounds(range)
  return {
    studyMs: sessionsInRange(data.sessions, range).reduce((total, session) => total + sessionMs(session), 0),
    leetcodeSolved: data.problems.filter((problem) => inDays(problem.solvedOn, days)).length,
    leetcodeReviews: data.problems.flatMap((problem) => problem.reviews).filter((review) => inDays(review.on, days)).length,
    mentalMathGames: data.games.filter((game) => inRange(game.playedAt, range)).length,
    brainteasers: Object.values(data.understoodAt).filter((time) => inRange(time, range)).length,
  }
}

/** The period's exams, soonest first. */
export function examsInPeriod(exams: Exam[], range: DateRange): Exam[] {
  const days = dayBounds(range)
  return exams.filter((exam) => inDays(exam.date, days)).sort((a, b) => a.date.localeCompare(b.date))
}

/** "+1", "−2", or "Same" for counts; "+1.5 h" or "−0.3 h" for study time. */
export function changeLabel(current: number, previous: number, isTime = false): string {
  const difference = current - previous
  if (difference === 0) return 'Same'
  const sign = difference > 0 ? '+' : '−'
  return `${sign}${isTime ? formatHours(Math.abs(difference)) : Math.abs(difference)}`
}
