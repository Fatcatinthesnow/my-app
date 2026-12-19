import { describe, expect, it } from 'vitest'
import { MARTINGALES_POOL, RANDOM_WALKS_POOL, TIME_SERIES_POOL, VOLATILITY_POOL } from './probabilityLevel4'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Probability level 4 questions', () => {
  it('uses martingales and optional stopping', () => {
    const [exit, duration, compensator, polya, wald] = MARTINGALES_POOL.generated
    // $1 aiming for $3 on a fair game.
    expectAnswer(exit, [1, 3])
    // 1 · (3 − 1).
    expectAnswer(duration, [2, 1])
    // Up 1 or down 1 at even odds: no drift.
    expectAnswer(compensator, [0, 1])
    expectAnswer(polya, [1, 2])
    // d4 until a 4: 4 rolls averaging 5/2.
    expectAnswer(wald, [10, 1])
  })

  it('solves random walk problems', () => {
    const [ruin, drift, hitting, returnToZero, ballot] = RANDOM_WALKS_POOL.generated
    // p = 2/3, r = 1/2, from 1 to 2: (1 − 1/2)/(1 − 1/4).
    expectAnswer(ruin, [2, 3])
    // 8 steps drifting 1/3 each.
    expectAnswer(drift, [8, 3])
    // Drift 1/3, reach 1.
    expectAnswer(hitting, [3, 1])
    // Back at 0 after 2 steps.
    expectAnswer(returnToZero, [1, 2])
    // 2 votes to 1.
    expectAnswer(ballot, [1, 3])
  })

  it('works with AR and MA models', () => {
    const [mean, variance, autocorrelation, forecast, ma, unitRoot] = TIME_SERIES_POOL.generated
    // −10/(1 − 1/2).
    expectAnswer(mean, [-20, 1])
    // 1/(1 − 1/4).
    expectAnswer(variance, [4, 3])
    expectAnswer(autocorrelation, [1, 2])
    // Mean 0, today −12, φ = 1/2.
    expectAnswer(forecast, [-6, 1])
    // 1 · (1 + 1/4).
    expectAnswer(ma, [5, 4])
    expectAnswer(unitRoot, [2, 1])
  })

  it('forecasts volatility', () => {
    const [sixteen, longRun, nextDay, ewma, arch] = VOLATILITY_POOL.generated
    // 1% a day is 16% a year.
    expectAnswer(sixteen, [16, 1])
    // (1/10)/(1 − 9/10).
    expectAnswer(longRun, [1, 1])
    // 1/10 + 0 + 4/5 · 1.
    expectAnswer(nextDay, [9, 10])
    expectAnswer(ewma, [9, 10])
    // (1/10)/(1/2).
    expectAnswer(arch, [1, 5])
  })
})
