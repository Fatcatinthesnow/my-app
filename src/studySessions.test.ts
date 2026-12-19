import { describe, expect, it } from 'vitest'
import {
  formatDuration,
  formatElapsed,
  formatExactDuration,
  formatHours,
  sessionsInRange,
  totalsByClass,
  type StudySession,
} from './studySessions'

const MINUTE = 60 * 1000

function session(classId: string, minutes: number, startedAt = 0): StudySession {
  return { id: crypto.randomUUID(), classId, startedAt, endedAt: startedAt + minutes * MINUTE }
}

describe('totalsByClass', () => {
  it('adds up time per class, largest first', () => {
    const totals = totalsByClass([session('cs', 90), session('math', 30), session('cs', 60)])
    expect(totals).toEqual([
      { classId: 'cs', totalMs: 150 * MINUTE },
      { classId: 'math', totalMs: 30 * MINUTE },
    ])
  })

  it('returns no totals when there are no sessions', () => {
    expect(totalsByClass([])).toEqual([])
  })
})

describe('sessionsInRange', () => {
  it('keeps sessions that started in the range, newest first', () => {
    const early = session('cs', 30, 1000)
    const late = session('cs', 30, 5000)
    const outside = session('cs', 30, 9000)
    expect(sessionsInRange([early, outside, late], { start: 1000, end: 9000 })).toEqual([late, early])
  })
})

describe('formatHours', () => {
  it('truncates instead of rounding', () => {
    expect(formatHours(90 * MINUTE)).toBe('1.5 h')
    expect(formatHours(45 * MINUTE)).toBe('0.7 h')
    expect(formatHours(119 * MINUTE)).toBe('1.9 h')
    expect(formatHours(18 * MINUTE)).toBe('0.3 h')
  })

  it('shows <0.1 h for totals under 6 minutes', () => {
    expect(formatHours(2 * MINUTE)).toBe('<0.1 h')
    expect(formatHours(6 * MINUTE)).toBe('0.1 h')
    expect(formatHours(0)).toBe('0.0 h')
  })
})

describe('durations', () => {
  it('formats elapsed time, exact durations, and short durations', () => {
    expect(formatElapsed(90 * MINUTE + 5000)).toBe('1:30:05')
    expect(formatExactDuration(92 * MINUTE + 10000)).toBe('1h 32m 10s')
    expect(formatExactDuration(25 * MINUTE)).toBe('25m 0s')
    expect(formatExactDuration(40000)).toBe('40s')
    expect(formatDuration(90 * MINUTE)).toBe('1h 30m')
    expect(formatDuration(25 * MINUTE)).toBe('25m')
  })
})
