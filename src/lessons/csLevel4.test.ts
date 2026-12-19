import { describe, expect, it } from 'vitest'
import { CONCURRENCY_POOL, EXECUTION_POOL, LOW_LATENCY_POOL, MATCHING_ENGINE_POOL } from './csLevel4'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Computer Science level 4 questions', () => {
  it('reasons about concurrency', () => {
    const [amdahl, pipeline, ring, pool, interleavings, little] = CONCURRENCY_POOL.generated
    // 1/(1/2 + 1/4).
    expectAnswer(amdahl, [4, 3])
    // Slowest stage 1 µs: a million a second.
    expectAnswer(pipeline, [1000, 1])
    // 9 & 7.
    expectAnswer(ring, [1, 1])
    // 5 tasks on 2 threads: 3 waves.
    expectAnswer(pool, [3, 1])
    expectAnswer(interleavings, [2, 1])
    // 1,000/s × 1/1000 s.
    expectAnswer(little, [1, 1])
  })

  it('counts low-latency costs', () => {
    const [lines, struct, cycles, fiber, branches] = LOW_LATENCY_POOL.generated
    // 40 bytes fit in one line.
    expectAnswer(lines, [1, 1])
    // Three chars need no padding.
    expectAnswer(struct, [3, 1])
    expectAnswer(cycles, [20, 1])
    // 200 km by microwave.
    expectAnswer(fiber, [2, 3])
    // 1,000 · 1/100 · 10.
    expectAnswer(branches, [100, 1])
  })

  it('pads structs to their alignment', () => {
    const [, struct] = LOW_LATENCY_POOL.generated
    // Field sizes chosen in order: 3 fields, then char, double, char (the classic padding example).
    const picks = [3, 0, 3, 0]
    const scripted = () => picks.shift() ?? 0
    const question = struct(scripted)
    expect(question.prompt).toContain('char f0; double f1; char f2;')
    // char at 0, double at 8–15, char at 16, rounded up to 24.
    expect(question).toMatchObject({ answer: { num: 24, den: 1 } })
  })

  it('runs a matching engine', () => {
    const [sweep, limit, priority, mid, cancel] = MATCHING_ENGINE_POOL.generated
    // 100 @ 100 and 100 @ 101 average 100.5.
    expectAnswer(sweep, [1, 2])
    // Only the 100 shares at 50 are at or below the limit.
    expectAnswer(limit, [100, 1])
    // The first resting order takes the whole 100.
    expectAnswer(priority, [0, 1])
    expectAnswer(mid, [2001, 2])
    expectAnswer(cancel, [98, 1])
  })

  it('measures market data and execution', () => {
    const [budget, gaps, perMessage, slippage, percentile] = EXECUTION_POOL.generated
    // 6 − (1 + 1 + 1 + 2).
    expectAnswer(budget, [1, 1])
    // 1000 to 1012 is 13 messages; 7 arrived.
    expectAnswer(gaps, [6, 1])
    expectAnswer(perMessage, [1000, 1])
    expectAnswer(slippage, [0, 1])
    // The 19th of 20 sorted values.
    expectAnswer(percentile, [5, 1])
  })
})
