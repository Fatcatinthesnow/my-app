import { describe, expect, it } from 'vitest'
import { DP_POOL, GRAPH_ALGORITHMS_POOL, MONTE_CARLO_POOL, NUMERICAL_POOL } from './csLevel3'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Computer Science level 3 questions', () => {
  it('runs graph algorithms', () => {
    const [bfs, dijkstra, topological, arbitrage, spanningTree] = GRAPH_ALGORITHMS_POOL.generated
    // A–B–C.
    expect(bfs(alwaysMin).prompt).toContain('edges A–B, B–C, B–D, B–E, B–F.')
    expectAnswer(bfs, [2, 1])
    expectAnswer(dijkstra, [1, 1])
    // B before C before D before A: one order.
    expectAnswer(topological, [1, 1])
    // 9/10 · 9/10 · 101/81 = 101/100.
    expect(arbitrage(alwaysMin).prompt).toContain('1 GBP buys 101/81 USD')
    expectAnswer(arbitrage, [1, 100])
    // Four vertices, all weights 1.
    expectAnswer(spanningTree, [3, 1])
  })

  it('solves dynamic programs', () => {
    const [ways, fewest, edit, lis, knapsack, rollOrStop, kadane] = DP_POOL.generated
    // 5, 2 + 2 + 1, 2 + 1 + 1 + 1, 1 × 5.
    expectAnswer(ways, [4, 1])
    // 6 = 5 + 1.
    expectAnswer(fewest, [2, 1])
    // kitten → sitting.
    expectAnswer(edit, [3, 1])
    expectAnswer(lis, [1, 1])
    // Four items of weight 1 and value 2 all fit.
    expectAnswer(knapsack, [8, 1])
    // Keep 4, 5, or 6 on the first roll: (4 + 5 + 6)/6 + (3/6)(7/2).
    expectAnswer(rollOrStop, [17, 4])
    expectAnswer(kadane, [3, 1])
  })

  it('reasons about simulation', () => {
    const [error, paths, pi, broadcast, controlVariate] = MONTE_CARLO_POOL.generated
    // 2/√100.
    expectAnswer(error, [1, 5])
    // (1 ÷ 1/4)².
    expectAnswer(paths, [16, 1])
    // 4 · 156/200.
    expectAnswer(pi, [78, 25])
    expectAnswer(broadcast, [4, 1])
    expectAnswer(controlVariate, [3, 4])
  })

  it('runs numerical methods', () => {
    const [bisection, newtonSquare, newtonCube, trapezoid, euler] = NUMERICAL_POOL.generated
    // 1/2^7 is the first width below 1/100.
    expectAnswer(bisection, [7, 1])
    // (1 + 2)/2.
    expectAnswer(newtonSquare, [3, 2])
    // 1 − (1 − 2)/3.
    expectAnswer(newtonCube, [4, 3])
    expectAnswer(trapezoid, [1, 2])
    // 1 + (1/2)(1/2).
    expectAnswer(euler, [5, 4])
  })
})
