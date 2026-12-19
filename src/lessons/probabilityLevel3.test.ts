import { describe, expect, it } from 'vitest'
import { ESTIMATION_POOL, LIMIT_THEOREMS_POOL, REGRESSION_POOL, TESTING_POOL } from './probabilityLevel3'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Probability level 3 questions', () => {
  it('applies the limit theorems', () => {
    const [standardError, diceSum, moreSamples, coinZ, proportion, meanVariance] = LIMIT_THEOREMS_POOL.generated
    // SD 2, 4 samples: 2/√4.
    expectAnswer(standardError, [1, 1])
    // Mean of 12 dice.
    expectAnswer(diceSum, [42, 1])
    // 20 trades, SE 2 times smaller: 20 · 4.
    expectAnswer(moreSamples, [80, 1])
    // 16 flips, 2 heads: (2 − 8)/2.
    expect(coinZ(alwaysMin).prompt).toContain('lands heads 2 times')
    expectAnswer(coinZ, [-3, 1])
    // 1/(2√4).
    expectAnswer(proportion, [1, 4])
    expectAnswer(meanVariance, [1, 1])
  })

  it('estimates parameters', () => {
    const [coin, exponential, poisson, uniform, sampleVariance, bias, mse] = ESTIMATION_POOL.generated
    expectAnswer(coin, [1, 5])
    // Times 1, 2, 3: 3/6.
    expectAnswer(exponential, [1, 2])
    expectAnswer(poisson, [0, 1])
    // Draws 1, 2, 3: the largest.
    expectAnswer(uniform, [3, 1])
    // −3, −2, −1: squared deviations 1 + 0 + 1, over 2.
    expectAnswer(sampleVariance, [1, 1])
    // Variance 2, n = 2: 2 · 1/2.
    expectAnswer(bias, [1, 1])
    // Bias −5, variance 1.
    expectAnswer(mse, [26, 1])
  })

  it('runs tests and builds intervals', () => {
    const [interval, discoveries, coinTest, sampleSize, sharpe] = TESTING_POOL.generated
    // 10 + 2 · 2/2.
    expectAnswer(interval, [12, 1])
    // 20 strategies at 1/20.
    expectAnswer(discoveries, [1, 1])
    // 36 heads in 64 flips is z = 1: don't reject.
    expect(coinTest(alwaysMin)).toMatchObject({ prompt: expect.stringContaining('36 times in 64'), correctIndex: 1 })
    // SD 2, margin 1: (2 · 2/1)².
    expectAnswer(sampleSize, [16, 1])
    // Sharpe 1/2 over 4 years.
    expectAnswer(sharpe, [1, 1])
  })

  it('fits regressions', () => {
    const [slope, beta, rSquared, threePoints, intercept, predict] = REGRESSION_POOL.generated
    // Cov −20, Var 1.
    expectAnswer(slope, [-20, 1])
    // 1/2 · 10/10.
    expectAnswer(beta, [1, 2])
    expectAnswer(rSquared, [1, 4])
    // All three y values equal: flat.
    expectAnswer(threePoints, [0, 1])
    // −10 − 1/2 · 1.
    expectAnswer(intercept, [-21, 2])
    // −5 + 1/2 · 1.
    expectAnswer(predict, [-9, 2])
  })
})
