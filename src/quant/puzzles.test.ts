import { describe, expect, it } from 'vitest'
import { PUZZLE_INDEX } from './puzzleIndex'
import { countByStatus, filterPuzzles, nextStatus, pickRandomPuzzle, withStatus, type PuzzleSummary } from './puzzles'

const PUZZLES: PuzzleSummary[] = [
  { id: 1, title: 'Easy odds', difficulty: 'easy', category: 'probability' },
  { id: 2, title: 'Hard odds', difficulty: 'hard', category: 'probability' },
  { id: 3, title: 'Hard game', difficulty: 'hard', category: 'strategy' },
]

describe('puzzle index', () => {
  it('lists every Brainstellar puzzle once', () => {
    expect(PUZZLE_INDEX).toHaveLength(101)
    expect(new Set(PUZZLE_INDEX.map((puzzle) => puzzle.id)).size).toBe(101)
  })
})

describe('filterPuzzles', () => {
  it('combines the difficulty and category filters', () => {
    expect(filterPuzzles(PUZZLES, { difficulty: 'hard', category: 'all' }).map((p) => p.id)).toEqual([2, 3])
    expect(filterPuzzles(PUZZLES, { difficulty: 'hard', category: 'strategy' }).map((p) => p.id)).toEqual([3])
    expect(filterPuzzles(PUZZLES, { difficulty: 'easy', category: 'strategy' })).toEqual([])
  })
})

describe('status', () => {
  it('cycles not tried → attempted → understood → not tried', () => {
    expect(nextStatus('not-tried')).toBe('attempted')
    expect(nextStatus('attempted')).toBe('understood')
    expect(nextStatus('understood')).toBe('not-tried')
  })

  it('forgets a puzzle set back to not tried', () => {
    const progress = withStatus(withStatus({}, 1, 'understood'), 2, 'attempted')
    expect(countByStatus(PUZZLES, progress)).toEqual({ 'not-tried': 1, attempted: 1, understood: 1 })
    expect(withStatus(progress, 1, 'not-tried')).toEqual({ 2: 'attempted' })
  })
})

describe('pickRandomPuzzle', () => {
  it('never picks a puzzle marked understood', () => {
    const progress = { 1: 'understood', 3: 'understood' } as const
    for (const roll of [0, 0.5, 0.99]) {
      expect(pickRandomPuzzle(PUZZLES, progress, null, () => roll)?.id).toBe(2)
    }
  })

  it('avoids the puzzle already open when there is another choice', () => {
    expect(pickRandomPuzzle(PUZZLES, { 1: 'understood' }, 2, () => 0)?.id).toBe(3)
    expect(pickRandomPuzzle(PUZZLES, { 1: 'understood', 3: 'understood' }, 2, () => 0)?.id).toBe(2)
  })

  it('returns nothing once every puzzle is understood', () => {
    const progress = { 1: 'understood', 2: 'understood', 3: 'understood' } as const
    expect(pickRandomPuzzle(PUZZLES, progress, null)).toBeNull()
  })
})
