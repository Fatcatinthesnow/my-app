import { describe, expect, it } from 'vitest'
import { routeFromHash } from './useScreen'

describe('routeFromHash', () => {
  it('opens each subtab from its address', () => {
    expect(routeFromHash('#/study/overview')).toEqual({ screen: 'overview', puzzleId: null, lesson: null })
    expect(routeFromHash('#/practice/mental-math')).toEqual({ screen: 'mental-math', puzzleId: null, lesson: null })
    expect(routeFromHash('#/arcade/dash')).toEqual({ screen: 'dash', puzzleId: null, lesson: null })
    expect(routeFromHash('#/arcade/cynthia')).toEqual({ screen: 'cynthia', puzzleId: null, lesson: null })
    expect(routeFromHash('#/career/roadmap')).toEqual({ screen: 'roadmap', puzzleId: null, lesson: null })
    expect(routeFromHash('#/career/interview')).toEqual({ screen: 'interview', puzzleId: null, lesson: null })
    expect(routeFromHash('#/career/internships')).toEqual({ screen: 'internships', puzzleId: null, lesson: null })
    expect(routeFromHash('#/practice/brainteasers/14')).toEqual({ screen: 'brainteasers', puzzleId: 14, lesson: null })
    expect(routeFromHash('#/practice/lessons/math')).toEqual({
      screen: 'lessons',
      puzzleId: null,
      lesson: { bookId: 'math', skillId: null },
    })
    expect(routeFromHash('#/practice/lessons/math/exponents-logs')).toEqual({
      screen: 'lessons',
      puzzleId: null,
      lesson: { bookId: 'math', skillId: 'exponents-logs' },
    })
  })

  it('opens a top tab’s first subtab when none is named', () => {
    expect(routeFromHash('')).toEqual({ screen: 'timer', puzzleId: null, lesson: null })
    expect(routeFromHash('#/study')).toEqual({ screen: 'timer', puzzleId: null, lesson: null })
    expect(routeFromHash('#/practice/nowhere')).toEqual({ screen: 'brainteasers', puzzleId: null, lesson: null })
    expect(routeFromHash('#/career')).toEqual({ screen: 'roadmap', puzzleId: null, lesson: null })
    expect(routeFromHash('#/arcade')).toEqual({ screen: 'dash', puzzleId: null, lesson: null })
  })

  it('still understands addresses from before there were subtabs', () => {
    expect(routeFromHash('#/stats')).toEqual({ screen: 'overview', puzzleId: null, lesson: null })
    expect(routeFromHash('#/study/stats')).toEqual({ screen: 'overview', puzzleId: null, lesson: null })
    expect(routeFromHash('#/study/week')).toEqual({ screen: 'overview', puzzleId: null, lesson: null })
    expect(routeFromHash('#/study/summary')).toEqual({ screen: 'overview', puzzleId: null, lesson: null })
    expect(routeFromHash('#/classes')).toEqual({ screen: 'classes', puzzleId: null, lesson: null })
    expect(routeFromHash('#/quant')).toEqual({ screen: 'brainteasers', puzzleId: null, lesson: null })
    expect(routeFromHash('#/quant/14')).toEqual({ screen: 'brainteasers', puzzleId: 14, lesson: null })
  })

  it('still opens LeetCode and Internships from their addresses before they moved', () => {
    expect(routeFromHash('#/study/leetcode')).toEqual({ screen: 'leetcode', puzzleId: null, lesson: null })
    expect(routeFromHash('#/quant/internships')).toEqual({ screen: 'internships', puzzleId: null, lesson: null })
    expect(routeFromHash('#/quant/leetcode')).toEqual({ screen: 'leetcode', puzzleId: null, lesson: null })
    expect(routeFromHash('#/internships')).toEqual({ screen: 'internships', puzzleId: null, lesson: null })
  })

  it('opens a book from its address from before Lessons were renamed from Roadmap', () => {
    expect(routeFromHash('#/quant/roadmap/math/derivatives')).toEqual({
      screen: 'lessons',
      puzzleId: null,
      lesson: { bookId: 'math', skillId: 'derivatives' },
    })
  })

  it('still opens every Quant subtab from its address before Quant was split into Practice and Career', () => {
    expect(routeFromHash('#/quant/roadmap')).toEqual({ screen: 'roadmap', puzzleId: null, lesson: null })
    expect(routeFromHash('#/quant/interview')).toEqual({ screen: 'interview', puzzleId: null, lesson: null })
    expect(routeFromHash('#/quant/mental-math')).toEqual({ screen: 'mental-math', puzzleId: null, lesson: null })
    expect(routeFromHash('#/quant/brainteasers/14')).toEqual({ screen: 'brainteasers', puzzleId: 14, lesson: null })
    expect(routeFromHash('#/quant/lessons/math')).toEqual({
      screen: 'lessons',
      puzzleId: null,
      lesson: { bookId: 'math', skillId: null },
    })
  })
})
