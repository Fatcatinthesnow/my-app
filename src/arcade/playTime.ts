import { sessionMs, type StudySession } from '../studySessions'

/** Study sessions saved since the arcade opened, minus time already played. */
export function playTimeLeftMs(sessions: StudySession[], earnedSince: number, spentMs: number): number {
  const earnedMs = sessions
    .filter((session) => session.endedAt >= earnedSince)
    .reduce((total, session) => total + sessionMs(session), 0)
  return Math.max(0, earnedMs - spentMs)
}

/** "12:05" for minutes and seconds, or "1:02:05" past an hour; rounds up, so 0:00 means none left. */
export function formatPlayTime(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}
