import { describe, expect, it } from 'vitest'
import { BINOMIAL_POOL, BLACK_SCHOLES_POOL, GREEKS_POOL, PAYOFFS_POOL } from './marketsLevel3'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Markets level 3 questions', () => {
  it('reads option payoffs and parity', () => {
    const [payoff, parity, breakeven, spread, arbitrage] = PAYOFFS_POOL.generated
    // A 40 call with the stock at 10.
    expectAnswer(payoff, [0, 1])
    // C = 11 + 30 − 40.
    expectAnswer(parity, [1, 1])
    expectAnswer(breakeven, [44, 1])
    // 5 wide, paid 1/2.
    expectAnswer(spread, [9, 2])
    // Fair call 9 + 35 − 40 = 4, quoted at 1.
    expectAnswer(arbitrage, [3, 1])
  })

  it('prices options on binomial trees', () => {
    const [probability, oneStep, delta, twoStep, digital] = BINOMIAL_POOL.generated
    // (1 − 4/5)/(6/5 − 4/5).
    expectAnswer(probability, [1, 2])
    // An ATM put pays 20 in the down state, weighted 1/2.
    expectAnswer(oneStep, [10, 1])
    // Strike 95: (25 − 0)/(120 − 80).
    expectAnswer(delta, [5, 8])
    // Strike 90 on 144, 96, 64: (54 + 2 · 6)/4.
    expectAnswer(twoStep, [33, 2])
    expectAnswer(digital, [1, 2])
  })

  it('uses Black–Scholes shortcuts', () => {
    const [atm, implied, d, move, forward] = BLACK_SCHOLES_POOL.generated
    // 0.4 · 50 · 0.2 · 0.5.
    expectAnswer(atm, [2, 1])
    expectAnswer(implied, [1, 5])
    // σ√T/2 = 0.2 · 0.5/2.
    expectAnswer(d, [1, 20])
    expectAnswer(move, [5, 1])
    // (1/16 − 1/25 · 1/4)/(3/4).
    expectAnswer(forward, [7, 100])
  })

  it('works with the Greeks', () => {
    const [hedge, deltaGamma, thetaVega, portfolio, scalp] = GREEKS_POOL.generated
    expectAnswer(hedge, [50, 1])
    // 1/2 · (−6) + 1/2 · 1/20 · 36.
    expectAnswer(deltaGamma, [-21, 10])
    expect(thetaVega(alwaysMin).prompt).toContain('over 1 day?')
    expectAnswer(thetaVega, [-1, 20])
    // 50 − (−50) − 50.
    expectAnswer(portfolio, [50, 1])
    // 1/2 · 1/10 · 1 − 1/10.
    expectAnswer(scalp, [-1, 20])
  })
})
