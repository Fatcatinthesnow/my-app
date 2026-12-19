import { describe, expect, it } from 'vitest'
import { BAYES_POOL, COMBINATORICS_POOL, EXPECTED_VALUE_POOL, PROBABILITY_BASICS_POOL } from './probabilityLevel1'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectQuestion(maker: QuestionMaker, prompt: string | undefined, answer: [number, number]) {
  const question = maker(alwaysMin)
  if (prompt !== undefined) expect(question.prompt).toBe(prompt)
  expect(question).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Probability level 1 questions', () => {
  it('counts correctly', () => {
    const [ordered, committee, anagrams, starsAndBars, repeats, grid, table] = COMBINATORICS_POOL.generated
    // 5 runners, gold/silver/bronze: 5 · 4 · 3.
    expectQuestion(ordered, undefined, [60, 1])
    // 6 choose 2.
    expectQuestion(committee, 'How many ways are there to choose a team of 2 from 6 people?', [15, 1])
    // LEVEL: 5!/(2! · 2!).
    expectQuestion(anagrams, 'How many different arrangements are there of the letters in LEVEL?', [30, 1])
    // 4 coins, 2 children, some may get none: 5 choose 1.
    expectQuestion(starsAndBars, undefined, [5, 1])
    // 5 symbols, length 3: 125 − 60.
    expectQuestion(repeats, undefined, [65, 1])
    // (2, 2): 4 choose 2.
    expectQuestion(grid, undefined, [6, 1])
    // 4 people: 3!.
    expectQuestion(table, undefined, [6, 1])
  })

  it('works out basic probabilities', () => {
    const [diceSum, atLeastOne, divisible, union, cards, exactHeads] = PROBABILITY_BASICS_POOL.generated
    expectQuestion(diceSum, 'Two fair dice are rolled. What is the probability their sum is 2?', [1, 36])
    // Coin, 2 flips: 1 − 1/4.
    expectQuestion(atLeastOne, undefined, [3, 4])
    // 1 to 50 divisible by 2 or 3: 25 + 16 − 8 = 33.
    expectQuestion(divisible, undefined, [33, 50])
    // P(A) = P(B) = 1/2: 1 − 1/4.
    expectQuestion(union, undefined, [3, 4])
    // Same suit: 12/51.
    expectQuestion(cards, undefined, [4, 17])
    // 3 flips, exactly 1 head: 3/8.
    expectQuestion(exactHeads, undefined, [3, 8])
  })

  it('updates with Bayes’ theorem', () => {
    const [disease, diceGivenSum, urns, total, twoHeaded, secondDraw] = BAYES_POOL.generated
    // 1% sick, 90% caught, 10% false positives: 0.009/(0.009 + 0.099) = 1/12.
    expectQuestion(disease, undefined, [1, 12])
    // Sum 4: (1,3), (2,2), (3,1); two of them include a 1.
    expectQuestion(diceGivenSum, undefined, [2, 3])
    // Urn A 1 of 4 red, urn B 1 of 4 red: equal.
    expectQuestion(urns, undefined, [1, 2])
    // 1/2 · 1/2 + 1/2 · 1/10.
    expectQuestion(total, undefined, [3, 10])
    // One flip, heads: 2/3.
    expectQuestion(twoHeaded, undefined, [2, 3])
    // 2 red, 2 blue, second red: 1/3.
    expectQuestion(secondDraw, undefined, [1, 3])
  })

  it('prices games by expected value', () => {
    const [dieGame, waiting, linearity, reroll, maxOfTwo, collector] = EXPECTED_VALUE_POOL.generated
    // Paid the face value: 21/6.
    expectQuestion(dieGame, undefined, [7, 2])
    // A head with a fair coin: 2 tries.
    expectQuestion(waiting, undefined, [2, 1])
    // Sum of 2 dice.
    expectQuestion(linearity, 'What is the expected sum of 2 fair dice?', [7, 1])
    // d4, keep 3 or 4: (3 + 4)/4 + (2/4) · 5/2 = 3.
    expectQuestion(reroll, undefined, [3, 1])
    // Max of two d4: (1 + 6 + 15 + 28)/16.
    expectQuestion(maxOfTwo, undefined, [25, 8])
    // 2-sided die: 2/2 + 2/1.
    expectQuestion(collector, undefined, [3, 1])
  })
})
