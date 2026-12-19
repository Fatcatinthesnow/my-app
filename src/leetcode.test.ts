import { describe, expect, it } from 'vitest'
import {
  dueForReview,
  emptyProblem,
  filterProblems,
  readProblems,
  reviewLabel,
  reviewStatus,
  solveStreaks,
  validateProblem,
  type SolvedProblem,
} from './leetcode'

const TODAY = '2026-10-24'

function solved(id: string, solvedOn: string, extra: Partial<SolvedProblem> = {}): SolvedProblem {
  return { ...emptyProblem(solvedOn), id, title: `Problem ${id}`, number: Number(id), reviews: [], ...extra }
}

describe('solveStreaks', () => {
  it('is zero with nothing logged', () => {
    expect(solveStreaks([], TODAY)).toEqual({ current: 0, best: 0 })
  })

  it('counts days in a row up to today, once per day however many were solved', () => {
    const problems = [solved('1', '2026-10-22'), solved('2', '2026-10-23'), solved('3', '2026-10-24'), solved('4', '2026-10-24')]
    expect(solveStreaks(problems, TODAY)).toEqual({ current: 3, best: 3 })
  })

  it('keeps the streak through yesterday while today has no solve yet, and breaks it after a missed day', () => {
    expect(solveStreaks([solved('1', '2026-10-23')], TODAY).current).toBe(1)
    expect(solveStreaks([solved('1', '2026-10-22')], TODAY).current).toBe(0)
  })

  it('finds the best run anywhere, across a month boundary', () => {
    const problems = [
      solved('1', '2026-09-29'),
      solved('2', '2026-09-30'),
      solved('3', '2026-10-01'),
      solved('4', '2026-10-02'),
      solved('5', '2026-10-24'),
    ]
    expect(solveStreaks(problems, TODAY)).toEqual({ current: 1, best: 4 })
  })
})

describe('validateProblem', () => {
  const valid = { ...emptyProblem(TODAY), number: 1, title: 'Two Sum' }

  it('accepts a complete problem, with or without a number', () => {
    expect(validateProblem(valid, [], TODAY)).toBeNull()
    expect(validateProblem({ ...valid, number: null }, [], TODAY)).toBeNull()
  })

  it('rejects a missing title, a bad number, a future date, and a non-https link', () => {
    expect(validateProblem({ ...valid, title: '' }, [], TODAY)).toBe('Enter the problem’s title.')
    expect(validateProblem({ ...valid, number: 0 }, [], TODAY)).toMatch(/whole number/)
    expect(validateProblem({ ...valid, number: 2.5 }, [], TODAY)).toMatch(/whole number/)
    expect(validateProblem({ ...valid, number: Number.NaN }, [], TODAY)).toMatch(/whole number/)
    expect(validateProblem({ ...valid, solvedOn: '2026-10-25' }, [], TODAY)).toMatch(/future/)
    expect(validateProblem({ ...valid, url: 'leetcode.com' }, [], TODAY)).toMatch(/full web address/)
    expect(validateProblem({ ...valid, url: 'http://leetcode.com' }, [], TODAY)).toBe('Use an https:// link.')
  })

  it('rejects the same problem twice, by number or by title', () => {
    const logged = [solved('1', TODAY, { title: 'Two Sum' })]
    expect(validateProblem(valid, logged, TODAY)).toBe('1. Two Sum is already logged. Edit that entry instead.')
    expect(validateProblem({ ...valid, number: null, title: 'two sum' }, logged, TODAY)).toMatch(/already logged/)
    expect(validateProblem({ ...valid, number: 2, title: 'Add Two Numbers' }, logged, TODAY)).toBeNull()
  })
})

describe('filterProblems', () => {
  it('filters by difficulty and topic and puts the newest solve first', () => {
    const problems = [
      solved('1', '2026-10-01', { difficulty: 'easy', topic: 'Arrays' }),
      solved('2', '2026-10-20', { difficulty: 'medium', topic: 'Arrays' }),
      solved('3', '2026-10-10', { difficulty: 'easy', topic: 'Trees' }),
    ]
    expect(filterProblems(problems, { difficulty: 'all', topic: 'all' }).map((problem) => problem.id)).toEqual(['2', '3', '1'])
    expect(filterProblems(problems, { difficulty: 'easy', topic: 'all' }).map((problem) => problem.id)).toEqual(['3', '1'])
    expect(filterProblems(problems, { difficulty: 'all', topic: 'Arrays' }).map((problem) => problem.id)).toEqual(['2', '1'])
  })
})

describe('review schedule', () => {
  it('comes back 3 days after solving, then 7, then 30, then is done', () => {
    const problem = solved('1', '2026-10-01')
    expect(reviewStatus(problem)).toEqual({ stage: 0, nextReviewOn: '2026-10-04' })
    const once = { ...problem, reviews: [{ on: '2026-10-05', result: 'solved' as const }] }
    expect(reviewStatus(once)).toEqual({ stage: 1, nextReviewOn: '2026-10-12' })
    const twice = { ...once, reviews: [...once.reviews, { on: '2026-10-12', result: 'solved' as const }] }
    expect(reviewStatus(twice)).toEqual({ stage: 2, nextReviewOn: '2026-11-11' })
    const thrice = { ...twice, reviews: [...twice.reviews, { on: '2026-11-11', result: 'solved' as const }] }
    expect(reviewStatus(thrice)).toEqual({ stage: 3, nextReviewOn: null })
    expect(reviewLabel(thrice, TODAY)).toBe('Reviews done')
  })

  it('starts over 3 days after a struggle', () => {
    const problem = solved('1', '2026-10-01', {
      reviews: [
        { on: '2026-10-04', result: 'solved' },
        { on: '2026-10-11', result: 'struggled' },
      ],
    })
    expect(reviewStatus(problem)).toEqual({ stage: 0, nextReviewOn: '2026-10-14' })
  })

  it('lists problems due by today, most overdue first, with a label for each', () => {
    const problems = [solved('1', '2026-10-21'), solved('2', '2026-10-15'), solved('3', '2026-10-23')]
    expect(dueForReview(problems, TODAY).map((problem) => problem.id)).toEqual(['2', '1'])
    expect(reviewLabel(problems[0], TODAY)).toBe('Review today')
    expect(reviewLabel(problems[1], TODAY)).toBe('Review 6 days overdue')
    expect(reviewLabel(problems[2], TODAY)).toBe('Review in 2 days')
  })
})

describe('readProblems', () => {
  it('gives problems saved before the review queue an empty review history', () => {
    const { reviews: _reviews, ...beforeReviews } = solved('1', TODAY)
    expect(readProblems([beforeReviews])).toEqual([solved('1', TODAY)])
  })

  it('keeps whole problems and drops anything else', () => {
    const good = solved('1', TODAY)
    expect(readProblems([good, { ...good, id: 'x', topic: 'Cooking' }, null, 'junk'])).toEqual([good])
    expect(readProblems({ not: 'a list' })).toEqual([])
  })
})
