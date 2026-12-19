import { describe, expect, it } from 'vitest'
import { BITS_POOL, COMPLEXITY_POOL, PYTHON_POOL, RECURSION_POOL } from './csLevel1'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

function expectChoice(maker: QuestionMaker, correct: string) {
  const question = maker(alwaysMin)
  expect(question.kind === 'choice' && question.choices[question.correctIndex]).toBe(correct)
}

describe('Computer Science level 1 questions', () => {
  it('reads Python', () => {
    const [rangeSum, comprehension, division, letters, slice, squares] = PYTHON_POOL.generated
    expect(rangeSum(alwaysMin).prompt).toBe('In Python, what is sum(range(0, 4, 2))?')
    expectAnswer(rangeSum, [2, 1])
    // Even numbers below 10.
    expectAnswer(comprehension, [5, 1])
    // −5 // 2 floors to −3 in Python.
    expectAnswer(division, [-3, 1])
    // "m" in "mississippi".
    expectAnswer(letters, [1, 1])
    // Six 1s, nums[1:-1] keeps four.
    expectAnswer(slice, [4, 1])
    // 0 + 1 + 4.
    expectAnswer(squares, [5, 1])
  })

  it('analyzes running times', () => {
    const [snippet, pairs, scaling, binarySearch, recurrence] = COMPLEXITY_POOL.generated
    expectChoice(snippet, 'O(n^{2})')
    // 5 choose 2.
    expectAnswer(pairs, [10, 1])
    // O(n) doubling n doubles 1 s.
    expectAnswer(scaling, [2, 1])
    expectAnswer(binarySearch, [3, 1])
    expectChoice(recurrence, 'O(n log n)')
  })

  it('traces recursion', () => {
    const [fib, calls, hanoi, stairs, formula, depth] = RECURSION_POOL.generated
    expectAnswer(fib, [5, 1])
    // calls(3) = 1 + calls(2) + calls(1) = 1 + 3 + 1.
    expectAnswer(calls, [5, 1])
    expectAnswer(hanoi, [7, 1])
    // 4 stairs with steps of 1, 2, or 3: 1, 1, 2, 4, 7.
    expectAnswer(stairs, [7, 1])
    // f(3) = 0 + 2(1 + 2 + 3).
    expectAnswer(formula, [12, 1])
    // 2 → 1 → 0: two halvings.
    expectAnswer(depth, [2, 1])
  })

  it('works with bits', () => {
    const [count, clearLowest, operator, shift, twos, xor] = BITS_POOL.generated
    expectAnswer(count, [1, 1])
    // 2 & 1.
    expectAnswer(clearLowest, [0, 1])
    // 1 & 1.
    expectAnswer(operator, [1, 1])
    // 1 << 1.
    expectAnswer(shift, [2, 1])
    // −1 is 255 in 8 bits.
    expectAnswer(twos, [255, 1])
    expectAnswer(xor, [1, 1])
  })
})
