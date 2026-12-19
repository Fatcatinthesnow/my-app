import type { DateRange } from './periods'

export interface StudySession {
  id: string
  classId: string
  startedAt: number
  endedAt: number
}

export interface RunningTimer {
  classId: string
  startedAt: number
}

export interface ClassTotal {
  classId: string
  totalMs: number
}

const MS_PER_HOUR = 60 * 60 * 1000

export function sessionMs(session: StudySession): number {
  return session.endedAt - session.startedAt
}

/** Total study time per class, largest first. */
export function totalsByClass(sessions: StudySession[]): ClassTotal[] {
  const totals = new Map<string, number>()
  for (const session of sessions) {
    totals.set(session.classId, (totals.get(session.classId) ?? 0) + sessionMs(session))
  }
  return [...totals]
    .map(([classId, totalMs]) => ({ classId, totalMs }))
    .sort((a, b) => b.totalMs - a.totalMs)
}

/** Sessions that started inside the range, newest first. */
export function sessionsInRange(sessions: StudySession[], range: DateRange): StudySession[] {
  return sessions
    .filter((session) => session.startedAt >= range.start && session.startedAt < range.end)
    .sort((a, b) => b.startedAt - a.startedAt)
}

/** Formats a duration in hours truncated (not rounded) to one decimal, e.g. 45 min → "0.7 h"; tiny totals show "<0.1 h". */
export function formatHours(ms: number): string {
  const hours = ms / MS_PER_HOUR
  // The small epsilon keeps float error from turning an exact 0.3 into 0.2.
  const truncated = Math.floor(hours * 10 + 1e-9) / 10
  if (truncated === 0 && hours > 0) return '<0.1 h'
  return `${truncated.toFixed(1)} h`
}

/** Formats a duration as H:MM:SS for the running timer. */
export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/** Formats a duration exactly, e.g. "1h 32m 10s", "25m 0s", or "40s". */
export function formatExactDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

/** Formats a duration as e.g. "1h 30m" or "25m" for the session list. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.round(ms / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
}

export const sessionDateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
