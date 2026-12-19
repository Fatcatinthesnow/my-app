import { describe, expect, it } from 'vitest'
import type { MentalMathGame } from '../mentalMath/games'
import { BOOKS } from '../lessons/books'
import { PUZZLE_INDEX } from './puzzleIndex'
import { currentStageIndex, goalProgress, STAGES, toggleCheck, type RoadmapProgressData } from './roadmap'

const EMPTY: RoadmapProgressData = { games: [], puzzles: {}, mastery: {}, attempts: [], checks: {} }

function game(score: number, durationSeconds = 120, mode: MentalMathGame['mode'] = 'zetamac'): MentalMathGame {
  return { id: String(Math.random()), mode, durationSeconds, score, playedAt: 0, questions: [] }
}

describe('roadmap goals', () => {
  it('measures Zetamac from 2-minute Zetamac games only', () => {
    const games = [game(34), game(80, 300), game(90, 120, 'fractions')]
    const progress = goalProgress({ kind: 'zetamac', target: 45 }, { ...EMPTY, games })
    expect(progress).toMatchObject({ current: 34, target: 45, done: false })
    expect(goalProgress({ kind: 'zetamac', target: 30 }, { ...EMPTY, games }).done).toBe(true)
  })

  it('counts understood brainteasers, and only hard or deadly ones when asked', () => {
    const easy = PUZZLE_INDEX.find((puzzle) => puzzle.difficulty === 'easy')!
    const hard = PUZZLE_INDEX.find((puzzle) => puzzle.difficulty === 'hard')!
    const attempted = PUZZLE_INDEX.find((puzzle) => puzzle.difficulty === 'deadly')!
    const puzzles = { [easy.id]: 'understood', [hard.id]: 'understood', [attempted.id]: 'attempted' } as const
    expect(goalProgress({ kind: 'puzzles', target: 15 }, { ...EMPTY, puzzles }).current).toBe(2)
    expect(goalProgress({ kind: 'puzzles', target: 5, hardOnly: true }, { ...EMPTY, puzzles }).current).toBe(1)
  })

  it('counts a lesson level as done when its skills are mastered or its exam was passed', () => {
    const [first, second] = BOOKS[0].levels[0].skills
    const mastery = { [first.id]: 100, [second.id]: 60 }
    const goal = { kind: 'level', bookId: 'math', level: 1 } as const
    expect(goalProgress(goal, { ...EMPTY, mastery })).toMatchObject({ current: 1, target: 4, done: false })

    const attempts = [{ trackId: 'math', level: 1, score: 18, total: 20, finishedAt: 0 }] as const
    expect(goalProgress(goal, { ...EMPTY, attempts: [...attempts] })).toMatchObject({ current: 4, done: true })
  })

  it('ticks and unticks hand-checked goals', () => {
    const checks = toggleCheck({}, 'resume')
    expect(goalProgress({ kind: 'check', id: 'resume', label: 'Resume', shortLabel: 'Resume' }, { ...EMPTY, checks }).done).toBe(true)
    expect(toggleCheck(checks, 'resume')).toEqual({})
  })
})

describe('current stage', () => {
  it('starts at the first stage and moves on once all its goals are done', () => {
    expect(currentStageIndex(EMPTY)).toBe(0)

    const understood = Object.fromEntries(PUZZLE_INDEX.map((puzzle) => [puzzle.id, 'understood' as const]))
    const attempts = BOOKS.flatMap((book) =>
      book.levels.map((_, index) => ({ trackId: book.id, level: index + 1, score: 20, total: 20, finishedAt: 0 })),
    )
    const measuredDone = { ...EMPTY, games: [game(60)], puzzles: understood, attempts }
    expect(currentStageIndex(measuredDone)).toBe(2)

    const checkIds = STAGES.flatMap((stage) => stage.goals.flatMap((goal) => (goal.kind === 'check' ? [goal.id] : [])))
    const checks = Object.fromEntries(checkIds.map((id) => [id, true as const]))
    expect(currentStageIndex({ ...measuredDone, checks })).toBeNull()
  })
})
