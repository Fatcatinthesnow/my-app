import { describe, expect, it } from 'vitest'
import { HASH_MAPS_POOL, SORTING_POOL, STACKS_QUEUES_HEAPS_POOL, TREES_GRAPHS_POOL } from './csLevel2'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Computer Science level 2 questions', () => {
  it('uses hash maps and sets', () => {
    const [twoSum, counting, setOperation, firstUnique, subarrays, anagrams] = HASH_MAPS_POOL.generated
    // Six 1s never add to 6.
    expectAnswer(twoSum, [0, 1])
    expectAnswer(counting, [1, 1])
    // {1} & {1}.
    expectAnswer(setOperation, [1, 1])
    // "level": v at index 2.
    expectAnswer(firstUnique, [2, 1])
    // Five −2s never sum to 2.
    expectAnswer(subarrays, [0, 1])
    // "rat" and "evil".
    expectAnswer(anagrams, [2, 1])
  })

  it('traces stacks, queues, and heaps', () => {
    const [stack, queue, depth, heap, heapIndex, leaders] = STACKS_QUEUES_HEAPS_POOL.generated
    // Push and pop alternate, leaving an empty stack, then 5 is pushed.
    expectAnswer(stack, [5, 1])
    // The queue ends [4, 5].
    expectAnswer(queue, [4, 1])
    // ()()().
    expectAnswer(depth, [1, 1])
    expectAnswer(heap, [1, 1])
    // Parent of index 1.
    expectAnswer(heapIndex, [0, 1])
    // Six equal values: none has anything greater to its right.
    expectAnswer(leaders, [6, 1])
  })

  it('works with trees and graphs', () => {
    const [height, preorder, counts, components, minimumHeight] = TREES_GRAPHS_POOL.generated
    // Inserting 2, 3, …, 8 in order makes a chain: height 6, preorder 2, 3, ….
    expect(height(alwaysMin).prompt).toContain('Insert 2, 3, 4, 5, 6, 7, 8 in that order')
    expectAnswer(height, [6, 1])
    expectAnswer(preorder, [3, 1])
    // Vertices 0–5 with edges 0–2 and 0–3: {0, 2, 3}, {1}, {4}, {5}.
    expect(components(alwaysMin).prompt).toContain('edges 0–2, 0–3.')
    expectAnswer(components, [4, 1])
    // A perfect tree with 2 levels.
    expectAnswer(counts, [3, 1])
    // 2 nodes need height 1.
    expectAnswer(minimumHeight, [1, 1])
  })

  it('sorts and searches', () => {
    const [inversions, probes, bisect, searchOnAnswer, kth] = SORTING_POOL.generated
    // [2, 3, 4, 1] has 3 inversions.
    expect(inversions(alwaysMin).prompt).toContain('[2, 3, 4, 1]')
    expectAnswer(inversions, [3, 1])
    expectAnswer(probes, [1, 1])
    // Nothing is below 0.
    expectAnswer(bisect, [0, 1])
    // Smallest x with x² ≥ 10.
    expectAnswer(searchOnAnswer, [4, 1])
    expectAnswer(kth, [1, 1])
  })
})
