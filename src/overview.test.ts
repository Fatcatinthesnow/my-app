import { describe, expect, it } from 'vitest'
import { emptyProblem } from './leetcode'
import { periodRange } from './periods'
import { changeLabel, examsInPeriod, periodSummary, type PeriodData } from './overview'

// Saturday, October 24, 2026 at noon local time: the week runs Monday the 19th to Sunday the 25th.
const NOW = new Date(2026, 9, 24, 12).getTime()
const HOUR = 60 * 60 * 1000
const at = (date: number, hour = 12) => new Date(2026, 9, date, hour).getTime()

const data: PeriodData = {
  sessions: [
    { id: 's1', classId: 'cs124', startedAt: at(19, 9), endedAt: at(19, 9) + 2 * HOUR },
    { id: 's2', classId: 'cs124', startedAt: at(25, 22), endedAt: at(25, 22) + HOUR / 2 },
    { id: 's3', classId: 'cs124', startedAt: at(18, 20), endedAt: at(18, 20) + HOUR },
  ],
  problems: [
    { ...emptyProblem('2026-10-19'), id: 'p1', title: 'Two Sum', reviews: [{ on: '2026-10-22', result: 'solved' }] },
    { ...emptyProblem('2026-10-25'), id: 'p2', title: 'Valid Anagram', reviews: [] },
    { ...emptyProblem('2026-10-18'), id: 'p3', title: 'Contains Duplicate', reviews: [{ on: '2026-10-21', result: 'struggled' }] },
  ],
  games: [
    { id: 'g1', mode: 'zetamac', durationSeconds: 120, score: 30, playedAt: at(20), questions: [] },
    { id: 'g2', mode: 'zetamac', durationSeconds: 120, score: 31, playedAt: at(12), questions: [] },
  ],
  understoodAt: { 1: at(23), 2: at(26, 0) },
  exams: [
    { id: 'e1', classId: 'cs124', name: 'Midterm 2', date: '2026-10-25' },
    { id: 'e2', classId: 'cs124', name: 'Quiz', date: '2026-10-19' },
    { id: 'e3', classId: 'cs124', name: 'Final', date: '2026-10-26' },
  ],
}

describe('periodSummary', () => {
  it('counts only Monday through Sunday of the week', () => {
    expect(periodSummary(data, periodRange('week', 0, NOW))).toEqual({
      studyMs: 2.5 * HOUR,
      leetcodeSolved: 2,
      leetcodeReviews: 2,
      mentalMathGames: 1,
      brainteasers: 1,
    })
  })

  it('looks back a week with offset −1', () => {
    expect(periodSummary(data, periodRange('week', -1, NOW))).toEqual({
      studyMs: HOUR,
      leetcodeSolved: 1,
      leetcodeReviews: 0,
      mentalMathGames: 1,
      brainteasers: 0,
    })
  })
})

describe('periodSummary for a day and a month', () => {
  it('counts only that day, or that whole month', () => {
    expect(periodSummary(data, periodRange('day', 0, NOW))).toMatchObject({ leetcodeSolved: 0, brainteasers: 0 })
    expect(periodSummary(data, periodRange('day', -2, NOW))).toMatchObject({ leetcodeReviews: 1 })
    expect(periodSummary(data, periodRange('month', 0, NOW))).toEqual({
      studyMs: 3.5 * HOUR,
      leetcodeSolved: 3,
      leetcodeReviews: 2,
      mentalMathGames: 2,
      // Puzzle 2 was understood at midnight on the 26th: after this week, but still in October.
      brainteasers: 2,
    })
  })
})

describe('examsInPeriod', () => {
  it('lists the week’s exams soonest first', () => {
    expect(examsInPeriod(data.exams, periodRange('week', 0, NOW)).map((exam) => exam.name)).toEqual(['Quiz', 'Midterm 2'])
  })
})

describe('changeLabel', () => {
  it('signs counts and study time, and says Same for no change', () => {
    expect(changeLabel(3, 2)).toBe('+1')
    expect(changeLabel(1, 4)).toBe('−3')
    expect(changeLabel(2, 2)).toBe('Same')
    expect(changeLabel(2.5 * HOUR, HOUR, true)).toBe('+1.5 h')
    expect(changeLabel(0, HOUR / 2, true)).toBe('−0.5 h')
  })
})
