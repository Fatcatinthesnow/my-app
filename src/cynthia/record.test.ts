import { describe, expect, it } from 'vitest'
import type { CynthiaData, CynthiaHistoryEntry } from '../storage'
import { dailyResults, monthGrid, recordStats } from './record'

function entry(day: string, result: CynthiaHistoryEntry['result']): CynthiaHistoryEntry {
  return { day, result, team: [] }
}

function results(...entries: CynthiaHistoryEntry[]) {
  return dailyResults({ current: null, history: entries })
}

describe('daily results', () => {
  it('count only each day’s first battle', () => {
    const days = results(entry('2026-10-12', 'loss'), entry('2026-10-12', 'win'), entry('2026-10-13', 'win'))
    expect(Object.fromEntries(days)).toEqual({ '2026-10-12': 'loss', '2026-10-13': 'win' })
  })

  it('count an unfinished first battle as a loss, but not a battle still going today', () => {
    const data: CynthiaData = {
      current: { day: '2026-10-13', battle: { seed: '1,2,3,4', team: [], choices: [] }, result: null },
      history: [entry('2026-10-12', 'unfinished')],
    }
    expect(Object.fromEntries(dailyResults(data))).toEqual({ '2026-10-12': 'loss' })
  })
})

describe('record stats', () => {
  it('keep the streak going until today’s battle is done, and a missed day breaks it', () => {
    const days = results(
      entry('2026-10-05', 'win'),
      entry('2026-10-06', 'win'),
      entry('2026-10-07', 'win'),
      // No battle on the 8th.
      entry('2026-10-09', 'loss'),
      entry('2026-10-10', 'win'),
      entry('2026-10-11', 'win'),
      entry('2026-10-12', 'win'),
    )
    expect(recordStats(days, '2026-10-13')).toEqual({ currentStreak: 3, bestStreak: 3, wins: 6, daysPlayed: 7 })
    expect(recordStats(days, '2026-10-14').currentStreak).toBe(0)
  })

  it('carry a streak across the end of a month', () => {
    const days = results(entry('2026-09-30', 'win'), entry('2026-10-01', 'win'))
    expect(recordStats(days, '2026-10-01')).toMatchObject({ currentStreak: 2, bestStreak: 2 })
  })
})

describe('month grid', () => {
  it('lays October 2026 out in Monday-first weeks', () => {
    const weeks = monthGrid(2026, 9)
    // October 1, 2026 is a Thursday.
    expect(weeks[0]).toEqual([null, null, null, '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04'])
    expect(weeks.flat().filter(Boolean)).toHaveLength(31)
    expect(weeks.every((week) => week.length === 7)).toBe(true)
  })
})
