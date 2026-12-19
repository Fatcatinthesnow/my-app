import { describe, expect, it } from 'vitest'
import { INTEGRATION_POOL, MULTIVARIABLE_POOL, OPTIMIZATION_POOL, TAYLOR_POOL } from './mathLevel2'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Math level 2 questions', () => {
  it('integrates', () => {
    const [polynomial, substitution, gamma, density, average] = INTEGRATION_POOL.generated
    // ∫ from −2 to −1 of (−3x² − 6x − 5): −7 + 9 − 5.
    expect(polynomial(alwaysMin).prompt).toBe('Evaluate ∫ from −2 to −1 of (−3x^{2} − 6x − 5) dx.')
    expectAnswer(polynomial, [-3, 1])
    // u from 1 to 2: (2² − 1)/2.
    expectAnswer(substitution, [3, 2])
    // ∫ x e^{−x} = 1!.
    expectAnswer(gamma, [1, 1])
    // c · x on [0, 1] needs c = 2.
    expectAnswer(density, [2, 1])
    // Average of −3x² on [0, 1].
    expectAnswer(average, [-1, 1])
  })

  it('uses Taylor series and limits', () => {
    const [limit, coefficient, linear, sqrt, rationalLimit] = TAYLOR_POOL.generated
    expect(limit(alwaysMin).prompt).toBe('Evaluate the limit as x → 0 of sin(x)/(x).')
    expectAnswer(limit, [1, 1])
    // x² in e^{−3x}: 9/2!.
    expectAnswer(coefficient, [9, 2])
    // 1 + 2 · 1/100.
    expectAnswer(linear, [51, 50])
    // 1 + 1/20 − 1/800.
    expectAnswer(sqrt, [839, 800])
    expectAnswer(rationalLimit, [-9, 1])
  })

  it('handles functions of two variables', () => {
    const [partial, directional, classify, rectangle, uniforms] = MULTIVARIABLE_POOL.generated
    // f = −4x²y − 4xy² − 5x; ∂f/∂x = −8xy − 4y² − 5 at (−3, −3).
    expectAnswer(partial, [-113, 1])
    // ∇f = (12, 12) along (3/5, 4/5).
    expectAnswer(directional, [84, 5])
    // −4x² − 6xy − 4y²: determinant 64 − 36 > 0 and f_xx < 0.
    expect(classify(alwaysMin)).toMatchObject({ correctIndex: 1 })
    expectAnswer(rectangle, [1, 1])
    // P(X + Y < 1/2).
    expectAnswer(uniforms, [1, 8])
  })

  it('optimizes under constraints', () => {
    const [budget, closest, multiplier, minVariance, quadratic, meanVariance] = OPTIMIZATION_POOL.generated
    // Max xy with x + y = 2.
    expectAnswer(budget, [1, 1])
    // Distance² from the origin to −4x − 4y = −12: 144/32.
    expectAnswer(closest, [9, 2])
    expectAnswer(multiplier, [1, 1])
    // Two equal, uncorrelated assets: half each.
    expectAnswer(minVariance, [1, 2])
    // Max of −5x² − 12x − 10: −10 + 144/20.
    expectAnswer(quadratic, [-14, 5])
    // (1/20)/(1 · 1/25).
    expectAnswer(meanVariance, [5, 4])
  })
})
