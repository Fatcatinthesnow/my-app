import { describe, expect, it } from 'vitest'
import { averagesByKind, bestScore, gamesInRange, type MentalMathGame, type PlayedQuestion } from './games'

const DAY = 24 * 60 * 60 * 1000
const NOW = new Date(2026, 9, 11, 12).getTime()

function game(score: number, daysAgo: number, mode: MentalMathGame['mode'] = 'zetamac', durationSeconds = 120) {
  return { id: `${mode}-${score}-${daysAgo}`, mode, durationSeconds, score, playedAt: NOW - daysAgo * DAY, questions: [] }
}

describe('bestScore', () => {
  it('keeps each mode’s best from 2-minute games only', () => {
    const games = [game(40, 1), game(55, 2), game(70, 3, 'zetamac', 300), game(20, 1, 'fractions'), game(9, 1, 'big', 60)]
    expect(bestScore(games, 'zetamac')).toBe(55)
    expect(bestScore(games, 'fractions')).toBe(20)
    expect(bestScore(games, 'big')).toBeNull()
  })
})

describe('gamesInRange', () => {
  it('looks back a day, week, month, or 6 months, oldest first', () => {
    const games = [game(5, 100), game(1, 0.5), game(4, 40), game(2, 3), game(3, 20), game(9, 0.1, 'fractions')]
    const category = { mode: 'zetamac' as const, durationSeconds: 120 }
    const scores = (range: Parameters<typeof gamesInRange>[2]) =>
      gamesInRange(games, category, range, NOW).map((g) => g.score)

    expect(scores('D')).toEqual([1])
    expect(scores('W')).toEqual([2, 1])
    expect(scores('M')).toEqual([3, 2, 1])
    expect(scores('6M')).toEqual([5, 4, 3, 2, 1])
    expect(scores('All')).toEqual([5, 4, 3, 2, 1])
  })
})

describe('averagesByKind', () => {
  it('averages answered questions per kind, slowest first, skipping the one time ran out on', () => {
    const question = (kind: PlayedQuestion['kind'], ms: number, answered = true): PlayedQuestion => ({
      kind,
      prompt: '',
      answerText: '',
      ms,
      answered,
    })
    const averages = averagesByKind([
      question('addition', 1000),
      question('addition', 3000),
      question('square', 5000),
      question('square', 60_000, false),
    ])
    expect(averages.map(({ label, count, averageMs }) => [label, count, averageMs])).toEqual([
      ['Squares', 1, 5000],
      ['Addition', 2, 2000],
    ])
  })
})
