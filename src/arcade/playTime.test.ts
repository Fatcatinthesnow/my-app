import { describe, expect, it } from 'vitest'
import type { StudySession } from '../studySessions'
import { formatPlayTime, playTimeLeftMs } from './playTime'

const MINUTE = 60_000
/** When the Arcade opened in these tests. */
const ARCADE_OPENED = 1_000 * MINUTE

function studied(startMinute: number, minutes: number): StudySession {
  const startedAt = startMinute * MINUTE
  return { id: `s${startMinute}`, classId: 'c1', startedAt, endedAt: startedAt + minutes * MINUTE }
}

describe('Arcade play time', () => {
  it('is zero before any studying', () => {
    expect(playTimeLeftMs([], ARCADE_OPENED, 0)).toBe(0)
  })

  it('earns one minute of play for each minute studied, across sessions', () => {
    const sessions = [studied(1_100, 25), studied(1_200, 50)]
    expect(playTimeLeftMs(sessions, ARCADE_OPENED, 0)).toBe(75 * MINUTE)
  })

  it('doesn’t count sessions that ended before the Arcade opened', () => {
    const sessions = [studied(100, 60), studied(1_100, 30)]
    expect(playTimeLeftMs(sessions, ARCADE_OPENED, 0)).toBe(30 * MINUTE)
  })

  it('subtracts time already played', () => {
    expect(playTimeLeftMs([studied(1_100, 30)], ARCADE_OPENED, 10 * MINUTE)).toBe(20 * MINUTE)
  })

  it('never goes below zero after playing more than was earned', () => {
    expect(playTimeLeftMs([studied(1_100, 5)], ARCADE_OPENED, 8 * MINUTE)).toBe(0)
  })
})

describe('showing play time', () => {
  it('shows minutes and seconds under an hour', () => {
    expect(formatPlayTime(12 * MINUTE + 5_000)).toBe('12:05')
  })

  it('adds hours past an hour', () => {
    expect(formatPlayTime(62 * MINUTE + 5_000)).toBe('1:02:05')
  })

  it('rounds up, so 0:00 only shows when no time is left', () => {
    expect(formatPlayTime(1)).toBe('0:01')
    expect(formatPlayTime(0)).toBe('0:00')
  })

  it('shows a negative amount as 0:00', () => {
    expect(formatPlayTime(-5_000)).toBe('0:00')
  })
})
