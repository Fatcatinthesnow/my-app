import type { CynthiaData, CynthiaResult } from '../storage'
import { dayKey } from './teams'

/**
 * Each day's result: only the day's first battle counts. A first battle left unfinished counts
 * as a loss, like a forfeit; one still in progress today doesn't count yet.
 */
export function dailyResults(data: CynthiaData): Map<string, CynthiaResult> {
  const results = new Map<string, CynthiaResult>()
  for (const { day, result } of data.history) {
    if (!results.has(day)) results.set(day, result === 'win' ? 'win' : 'loss')
  }
  const { current } = data
  if (current?.result && !results.has(current.day)) results.set(current.day, current.result)
  return results
}

function shiftDay(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number)
  return dayKey(new Date(year, month - 1, date + days))
}

export interface RecordStats {
  /** Wins in a row up to today, or up to yesterday while today's battle isn't done. */
  currentStreak: number
  bestStreak: number
  wins: number
  daysPlayed: number
}

export function recordStats(results: Map<string, CynthiaResult>, today: string): RecordStats {
  let currentStreak = 0
  let day = results.has(today) ? today : shiftDay(today, -1)
  while (results.get(day) === 'win') {
    currentStreak += 1
    day = shiftDay(day, -1)
  }

  let bestStreak = 0
  for (const [start, result] of results) {
    // Count only from the first win of each run, so every run is walked once.
    if (result !== 'win' || results.get(shiftDay(start, -1)) === 'win') continue
    let length = 0
    while (results.get(shiftDay(start, length)) === 'win') length += 1
    bestStreak = Math.max(bestStreak, length)
  }

  const wins = [...results.values()].filter((result) => result === 'win').length
  return { currentStreak, bestStreak, wins, daysPlayed: results.size }
}

/** The days of a month laid out in Monday-first weeks, with null for the blanks around it. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const blanksBefore = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (string | null)[] = Array.from({ length: blanksBefore }, () => null)
  for (let date = 1; date <= daysInMonth; date++) cells.push(dayKey(new Date(year, month, date)))
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}
