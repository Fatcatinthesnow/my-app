import { describe, expect, it } from 'vitest'
import { INSTRUMENTS_POOL, ORDER_BOOK_POOL, PNL_POOL, TIME_VALUE_POOL } from './marketsLevel1'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Markets level 1 questions', () => {
  it('reads the order book', () => {
    const [spreadMid, bps, roundTrip, marketSell, depth] = ORDER_BOOK_POOL.generated
    // ($10.00 + $10.01)/2.
    expectAnswer(spreadMid, [2001, 200])
    // 2¢ on $20.
    expectAnswer(bps, [10, 1])
    // 100 shares × 1¢.
    expect(roundTrip(alwaysMin).prompt).toContain('The spread is 1 cent.')
    expectAnswer(roundTrip, [1, 1])
    // 100 shares fill entirely at the best bid.
    expectAnswer(marketSell, [0, 1])
    expectAnswer(depth, [100, 1])
  })

  it('tracks positions and P&L', () => {
    const [averageCost, short, position, total, percent] = PNL_POOL.generated
    // Average $7.50, sell 100 at $7.
    expectAnswer(averageCost, [-50, 1])
    // Short at $20, cover at $10.
    expectAnswer(short, [1000, 1])
    expectAnswer(position, [400, 1])
    // Sold everything at $15 after buying at $20.
    expectAnswer(total, [-500, 1])
    expectAnswer(percent, [-50, 1])
  })

  it('discounts and compounds', () => {
    const [future, present, perpetuity, effective, annuity] = TIME_VALUE_POOL.generated
    expectAnswer(future, [11, 1])
    expectAnswer(present, [10, 1])
    // $10/0.05.
    expectAnswer(perpetuity, [200, 1])
    // 1.05² − 1 = 10.25%.
    expectAnswer(effective, [41, 4])
    // 121/1.1 + 121/1.21 = 110 + 100.
    expectAnswer(annuity, [210, 1])
  })

  it('prices bonds and futures', () => {
    const [zero, coupon, duration, carry, futures, leverage] = INSTRUMENTS_POOL.generated
    expectAnswer(zero, [2000, 21])
    // 2/1.25 + 102/1.5625 = 66.88.
    expectAnswer(coupon, [1672, 25])
    // −2 × 0.1%.
    expectAnswer(duration, [-1, 5])
    // $40 × (1 + 5% × 1/2).
    expectAnswer(carry, [41, 1])
    expectAnswer(futures, [-1000, 1])
    expectAnswer(leverage, [20, 1])
  })
})
