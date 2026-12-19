import { describe, expect, it } from 'vitest'
import { MICROSTRUCTURE_POOL, PORTFOLIO_POOL, RISK_POOL, VOLATILITY_TRADING_POOL } from './marketsLevel4'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Markets level 4 questions', () => {
  it('trades volatility', () => {
    const [straddle, varianceSwap, skew, realized, vega] = VOLATILITY_TRADING_POOL.generated
    // Moved 25, paid 2.
    expectAnswer(straddle, [23, 1])
    // 10 × (7² − 15²).
    expectAnswer(varianceSwap, [-1760, 1])
    // Risk reversal 12 − 16.
    expectAnswer(skew, [-4, 1])
    // ±1% a day: 16% a year.
    expectAnswer(realized, [16, 1])
    expect(vega(alwaysMin).prompt).toContain('You own 1 straddle (')
    // 1 × 2 × 100 × 1/10 × (−4).
    expectAnswer(vega, [-80, 1])
  })

  it('applies portfolio theory', () => {
    const [sharpe, capm, beta, twoAsset, alpha, leverage] = PORTFOLIO_POOL.generated
    expectAnswer(sharpe, [1, 5])
    // 1 + 1/2 · (4 − 1).
    expectAnswer(capm, [5, 2])
    // Half at beta 1/2, half at 3/2.
    expectAnswer(beta, [1, 1])
    // Perfectly correlated 6% and 8%.
    expectAnswer(twoAsset, [7, 1])
    // CAPM says 3%; it returned −1%.
    expectAnswer(alpha, [-4, 1])
    expectAnswer(leverage, [5, 4])
  })

  it('measures risk', () => {
    const [parametric, scaling, shortfall, discrete, combined] = RISK_POOL.generated
    // 2 × 1% × $100,000.
    expectAnswer(parametric, [2000, 1])
    // $1,000 × √4.
    expectAnswer(scaling, [2000, 1])
    expectAnswer(shortfall, [-20, 1])
    // (1/50 · 25 + 3/100 · 5)/(1/20).
    expectAnswer(discrete, [13, 1])
    // Perfectly correlated: 300 + 400.
    expectAnswer(combined, [700, 1])
  })

  it('models market microstructure', () => {
    const [kyle, squareRoot, effective, imbalance, roll] = MICROSTRUCTURE_POOL.generated
    // 1/100 × (−10,000).
    expectAnswer(kyle, [-100, 1])
    // 100 bps × √(1/4).
    expectAnswer(squareRoot, [50, 1])
    expectAnswer(effective, [2, 1])
    expectAnswer(imbalance, [0, 1])
    // 2√1.
    expectAnswer(roll, [2, 1])
  })
})
