import { describe, expect, it } from 'vitest'
import { ADVERSE_SELECTION_POOL, ARBITRAGE_POOL, KELLY_POOL, MARKET_MAKING_POOL } from './marketsLevel2'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Markets level 2 questions', () => {
  it('makes markets', () => {
    const [quote, edge, flow, fair] = MARKET_MAKING_POOL.generated
    // Two dice, 1 wide: bid 7 − 1/2.
    expectAnswer(quote, [13, 2])
    // Sold 10 at 1/2 over fair.
    expectAnswer(edge, [5, 1])
    // 10 trades × 100 shares × 1¢.
    expectAnswer(flow, [10, 1])
    expectAnswer(fair, [7, 1])
  })

  it('prices adverse selection and inventory', () => {
    const [breakEven, glosten, skew, perTrade, risk] = ADVERSE_SELECTION_POOL.generated
    expect(breakEven(alwaysMin).prompt).toContain('moves 1 dollar against you')
    expectAnswer(breakEven, [1, 10])
    // P(high | buy) = 3/4: 3/4 · 82 + 1/4 · 80.
    expectAnswer(glosten, [163, 2])
    // Short 1,000 at k = 1/100: shade up by 10.
    expectAnswer(skew, [60, 1])
    // 1/2 − 1/10 · 2.
    expectAnswer(perTrade, [3, 10])
    expectAnswer(risk, [10, 1])
  })

  it('sizes bets with Kelly', () => {
    const [evenMoney, odds, continuous, path, half] = KELLY_POOL.generated
    // 2 · 11/20 − 1.
    expectAnswer(evenMoney, [1, 10])
    // (2 · 2/5 − 3/5)/2.
    expectAnswer(odds, [1, 10])
    // (1/20)/(1/5)².
    expectAnswer(continuous, [5, 4])
    // 100 · 6/5 · (4/5)².
    expectAnswer(path, [384, 5])
    expectAnswer(half, [1, 10])
  })

  it('spots arbitrage', () => {
    const [venues, sureBet, etf, carry, dutch] = ARBITRAGE_POOL.generated
    expectAnswer(venues, [1, 1])
    // Odds 5/2 and 2: implied 2/5 + 1/2 = 9/10, so each $1 returns 10/9.
    expectAnswer(sureBet, [1, 9])
    // Basket $30, ETF $27.
    expectAnswer(etf, [3, 1])
    // Fair $41, future $37.
    expectAnswer(carry, [4, 1])
    // Prices add to $45 for a $100 payout.
    expectAnswer(dutch, [55, 1])
  })
})
