import { describe, expect, it } from 'vitest'
import { periodLabel, periodRange } from './periods'

// Wednesday, October 7, 2026, at noon local time.
const NOW = new Date(2026, 9, 7, 12).getTime()

describe('periodRange', () => {
  it('covers today, or an earlier day', () => {
    expect(periodRange('day', 0, NOW)).toEqual({
      start: new Date(2026, 9, 7).getTime(),
      end: new Date(2026, 9, 8).getTime(),
    })
    expect(periodRange('day', -7, NOW).start).toBe(new Date(2026, 8, 30).getTime())
  })

  it('runs weeks Monday through Sunday', () => {
    expect(periodRange('week', 0, NOW)).toEqual({
      start: new Date(2026, 9, 5).getTime(),
      end: new Date(2026, 9, 12).getTime(),
    })
    expect(periodRange('week', -1, NOW).start).toBe(new Date(2026, 8, 28).getTime())
  })

  it('covers whole months, across year boundaries', () => {
    expect(periodRange('month', 0, NOW)).toEqual({
      start: new Date(2026, 9, 1).getTime(),
      end: new Date(2026, 10, 1).getTime(),
    })
    expect(periodRange('month', -10, NOW).start).toBe(new Date(2025, 11, 1).getTime())
  })
})

describe('periodLabel', () => {
  it('names recent periods and shows dates for older ones', () => {
    expect(periodLabel('week', 0, NOW).title).toBe('This week')
    expect(periodLabel('day', -1, NOW).title).toBe('Yesterday')
    expect(periodLabel('week', -2, NOW).title).toMatch(/Sep 21/)
  })
})
