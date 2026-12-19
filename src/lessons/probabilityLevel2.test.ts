import { describe, expect, it } from 'vitest'
import { DISTRIBUTIONS_POOL, EXPECTATION_TRICKS_POOL, MARKOV_POOL, VARIANCE_POOL } from './probabilityLevel2'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Probability level 2 questions', () => {
  it('knows the common distributions', () => {
    const [binomial, exactly, geometric, uniform, memoryless, poisson, zScore] = DISTRIBUTIONS_POOL.generated
    // Binomial(2, 1/2) has mean 1.
    expectAnswer(binomial, [1, 1])
    // 3 choose 1 · 1/2 · 1/4.
    expectAnswer(exactly, [3, 8])
    // Fail then succeed: 1/2 · 1/2.
    expectAnswer(geometric, [1, 4])
    // Uniform on [0, 2]: 4/12.
    expectAnswer(uniform, [1, 3])
    expectAnswer(memoryless, [5, 1])
    // Poisson(1) + Poisson(1) = Poisson(2): 2 + 4.
    expectAnswer(poisson, [6, 1])
    // Mean 6, SD 2, score 0.
    expect(zScore(alwaysMin).prompt).toContain('a score of 0')
    expectAnswer(zScore, [-3, 1])
  })

  it('works out variances and covariances', () => {
    const [die, transform, difference, correlated, correlation, diversification, table] = VARIANCE_POOL.generated
    // d4: (16 − 1)/12.
    expectAnswer(die, [5, 4])
    // Var(−3X − 10) with Var(X) = 1.
    expectAnswer(transform, [9, 1])
    expectAnswer(difference, [2, 1])
    // 1 + 1 + 2 · 1/2.
    expectAnswer(correlated, [3, 1])
    expectAnswer(correlation, [1, 2])
    // Two independent assets of variance 100.
    expectAnswer(diversification, [50, 1])
    // −4 or −3, equally likely.
    expectAnswer(table, [1, 4])
  })

  it('uses expectation tricks', () => {
    const [faces, birthdays, patterns, boxes, cards, records, orderStatistic] = EXPECTATION_TRICKS_POOL.generated
    // 6 · (1 − 25/36).
    expectAnswer(faces, [11, 6])
    // 5 choose 2 pairs, 365 days.
    expectAnswer(birthdays, [2, 73])
    // Runs in 3 flips: 1 + 2/2.
    expectAnswer(patterns, [2, 1])
    // 2 balls, 2 boxes: 2 · 1/4.
    expectAnswer(boxes, [1, 2])
    // 1 ace, 6 others.
    expectAnswer(cards, [3, 1])
    expectAnswer(records, [3, 2])
    // Smallest of 2 uniforms.
    expectAnswer(orderStatistic, [1, 3])
  })

  it('solves Markov chain waiting times', () => {
    const [pattern, penney, twoState, repeat, ladder, sixes] = MARKOV_POOL.generated
    // Die until 1 then 1: 6 + 36.
    expectAnswer(pattern, [42, 1])
    // HH against HT is an even race.
    expectAnswer(penney, [1, 2])
    expectAnswer(twoState, [1, 2])
    // d4 until a repeat: 1 + 4.
    expectAnswer(repeat, [5, 1])
    // 2 rungs, each taking 2 seconds on average.
    expectAnswer(ladder, [4, 1])
    expectAnswer(sixes, [12, 1])
  })

  it('knows the classic pattern races', () => {
    const [, penney] = MARKOV_POOL.generated
    // Length 3, then HHH (first option), then HTT (third of the remaining options).
    const picks = [3, 0, 2]
    const scripted = () => picks.shift() ?? 0
    // HHH against HTT: Conway odds (L(HTT,HTT) − L(HTT,HHH)) : (L(HHH,HHH) − L(HHH,HTT)) = 8 : 12.
    expect(penney(scripted)).toMatchObject({ prompt: expect.stringContaining('HHH or HTT'), answer: { num: 2, den: 5 } })
  })
})
