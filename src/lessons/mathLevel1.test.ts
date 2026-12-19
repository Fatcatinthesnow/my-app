import { describe, expect, it } from 'vitest'
import { ALGEBRA_POOL, DERIVATIVE_POOL, EXPONENT_LOG_POOL, SERIES_POOL } from './mathLevel1'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number, so every generated question is predictable. */
const alwaysMin = (min: number) => min

function expectQuestion(maker: QuestionMaker, prompt: string | undefined, answer: [number, number]) {
  const question = maker(alwaysMin)
  if (prompt !== undefined) expect(question.prompt).toBe(prompt)
  expect(question).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Math level 1 questions', () => {
  it('works out algebra, exponent, and log answers correctly', () => {
    const [linear, , , quadratic] = ALGEBRA_POOL.generated
    const [fractionalExponent, , logEvaluate] = EXPONENT_LOG_POOL.generated
    // x = −9, a = 2, b = −20, so 2x − 20 = −38.
    expectQuestion(linear, 'Solve for x: 2x − 20 = −38', [-9, 1])
    // Roots −9 and −8: x² + 17x + 72 = (x + 9)(x + 8).
    expectQuestion(quadratic, 'What is the larger solution of x^{2} + 17x + 72 = 0?', [-8, 1])
    expectQuestion(fractionalExponent, 'Evaluate 4^{1/2}.', [2, 1])
    expectQuestion(logEvaluate, 'Evaluate log_{2}(1/8).', [-3, 1])
  })

  it('works out derivative answers correctly', () => {
    const [powerRule, reciprocal, , chainRule, , tangentLine] = DERIVATIVE_POOL.generated
    // f′(x) = −12x² − 6, so f′(−3) = −108 − 6.
    expectQuestion(powerRule, 'If f(x) = −4x^{3} − 6x − 9, what is f′(−3)?', [-114, 1])
    // f′(x) = 6/x².
    expectQuestion(reciprocal, 'If f(x) = −6/x, what is f′(1)?', [6, 1])
    // The inside is −3 at x = −2: f′ = 2·(−3)·2.
    expectQuestion(chainRule, 'If f(x) = (2x + 1)^{2}, what is f′(−2)?', [-12, 1])
    // f(x) = x² − 6x − 9 at x = −4: slope −14, f(−4) = 31, d = 31 − (−14)(−4).
    expectQuestion(tangentLine, undefined, [-25, 1])
  })

  it('works out series answers correctly', () => {
    const [term, arithmeticSum, geometricFinite, geometricInfinite, telescoping] = SERIES_POOL.generated
    // −10 + 9·(−6).
    expectQuestion(term, 'An arithmetic sequence begins −10, −16, −22, … What is term number 10?', [-64, 1])
    // 1 + 3 + … + 15 is 8 odd numbers: 8² = 64.
    expectQuestion(arithmeticSum, 'What is 1 + 3 + 5 + … + 15?', [64, 1])
    expectQuestion(geometricFinite, 'What is 1 + 2 + 4 + … + 16?', [31, 1])
    expectQuestion(geometricInfinite, 'What is the sum of the infinite series 1 + 1/2 + 1/4 + …?', [2, 1])
    expectQuestion(telescoping, undefined, [5, 6])
  })
})
