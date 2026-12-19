import { describe, expect, it } from 'vitest'
import { BLACK_SCHOLES_PDE_POOL, BROWNIAN_POOL, ITO_POOL, SDE_POOL } from './mathLevel4'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Math level 4 questions', () => {
  it('knows Brownian motion', () => {
    const [increment, moments, quadratic, reflection, scaling] = BROWNIAN_POOL.generated
    // Var(−3W₂ − 3W₁) = 9 · 2 + 9 · 1 + 2 · 9 · 1.
    expectAnswer(increment, [45, 1])
    // E[W₁W₁] = 1.
    expectAnswer(moments, [1, 1])
    // (−5)² · 1.
    expectAnswer(quadratic, [25, 1])
    expectAnswer(reflection, [1, 5])
    expectAnswer(scaling, [1, 2])
  })

  it('applies Itô’s lemma', () => {
    const [power, martingale, square, logDrift, integral] = ITO_POOL.generated
    // d(W²) has drift 1.
    expectAnswer(power, [1, 1])
    // exp(−4W − bt) needs b = 16/2.
    expectAnswer(martingale, [8, 1])
    // 2 · (−5) · (−4) + 1.
    expectAnswer(square, [41, 1])
    // 1/20 − (1/5)²/2.
    expectAnswer(logDrift, [3, 100])
    // W₁ = −4: (16 − 1)/2.
    expectAnswer(integral, [15, 2])
  })

  it('solves SDEs', () => {
    const [gbm, ou, arithmetic, square] = SDE_POOL.generated
    expectAnswer(gbm, [3, 100])
    // σ² / (2θ) = 1/(2 · 1/2).
    expectAnswer(ou, [1, 1])
    // −10 + (−5) · 1.
    expectAnswer(arithmetic, [-15, 1])
    // 2/20 + 1/25.
    expectAnswer(square, [7, 50])
  })

  it('uses the Black–Scholes PDE', () => {
    const [theta, difference, stability, hedge] = BLACK_SCHOLES_PDE_POOL.generated
    // rV − rSΔ − ½σ²S²Γ = 1/10 − 1/4 − 1/50.
    expectAnswer(theta, [-17, 100])
    // Values 1, 2, 3: a straight line has no gamma.
    expectAnswer(difference, [0, 1])
    // (1/10)²/2.
    expectAnswer(stability, [1, 200])
    // 100 shares at delta 1/2.
    expectAnswer(hedge, [50, 1])
  })
})
