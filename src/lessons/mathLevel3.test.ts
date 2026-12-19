import { describe, expect, it } from 'vitest'
import { randomInt } from '../mentalMath/questions'
import { COVARIANCE_POOL, EIGENVALUES_POOL, MATRICES_POOL, PCA_POOL } from './mathLevel3'
import type { QuestionMaker } from './tests'

/** Always picks the smallest allowed number (and the first option), so every question is predictable. */
const alwaysMin = (min: number) => min

function expectAnswer(maker: QuestionMaker, answer: [number, number]) {
  expect(maker(alwaysMin)).toMatchObject({ answer: { num: answer[0], den: answer[1] } })
}

describe('Math level 3 questions', () => {
  it('works with matrices', () => {
    const [det2, det3, inverse, product, system, rank] = MATRICES_POOL.generated
    // Every entry −6: the rows are equal.
    expectAnswer(det2, [0, 1])
    expectAnswer(det3, [0, 1])
    // Rows (−4, −5) and (−5, −5), det −5: top-left of the inverse is −5/−5.
    expectAnswer(inverse, [1, 1])
    // (−4)(−4) + (−4)(−4).
    expectAnswer(product, [32, 1])
    expectAnswer(system, [-5, 1])
    expect(rank(alwaysMin)).toMatchObject({ correctIndex: 0 })
  })

  it('finds eigenvalues', () => {
    const [larger, traceDet, powers, shifted, eigenvector] = EIGENVALUES_POOL.generated
    // Eigenvalues −4 and −3.
    expectAnswer(larger, [-3, 1])
    // Upper triangular with −3s on the diagonal: product −27.
    expectAnswer(traceDet, [-27, 1])
    // (−3)² + (1/2)².
    expectAnswer(powers, [37, 4])
    // −6 shifted by −5.
    expectAnswer(shifted, [-11, 1])
    expectAnswer(eigenvector, [-5, 1])
  })

  it('makes every generated matrix have the eigenvalues it claims', () => {
    const [larger] = EIGENVALUES_POOL.generated
    for (let attempt = 0; attempt < 300; attempt++) {
      const question = larger(randomInt)
      const [a, b, c, d] = (question.prompt.match(/−?\d+/g) ?? []).map((text) => Number(text.replace('−', '-')))
      const answer = question.kind === 'number' ? question.answer.num : Number.NaN
      // The claimed eigenvalue solves λ² − (a + d)λ + (ad − bc) = 0.
      expect(answer * answer - (a + d) * answer + (a * d - b * c)).toBe(0)
    }
  })

  it('uses SVD and PCA', () => {
    const [singular, explained, needed, truncation, directional] = PCA_POOL.generated
    // Diagonal −9, −9.
    expectAnswer(singular, [9, 1])
    // Eigenvalues 8, 3, 1, 0: 8/12.
    expectAnswer(explained, [2, 3])
    // Eigenvalues 20, 8, 3, 1, 1: 20 already passes half of 33.
    expectAnswer(needed, [1, 1])
    // Singular values 10, 5, 2, 1, rank 1: 25 + 4 + 1.
    expectAnswer(truncation, [30, 1])
    // Variances 1, covariance −1, along (3/5, 4/5): 1 − 24/25.
    expectAnswer(directional, [1, 25])
  })

  it('works with covariance matrices', () => {
    const [portfolio, valid, correlation, cholesky, sumDifference, correlated] = COVARIANCE_POOL.generated
    // Half in each, variances 4, covariance −4: perfectly hedged.
    expectAnswer(portfolio, [0, 1])
    expectAnswer(valid, [1, 1])
    expectAnswer(correlation, [1, 2])
    expectAnswer(cholesky, [1, 1])
    expectAnswer(sumDifference, [0, 1])
    // √(1 − 9/25).
    expectAnswer(correlated, [4, 5])
  })

  it('never shows a negative variance', () => {
    const [portfolio] = COVARIANCE_POOL.generated
    const directional = PCA_POOL.generated[4]
    for (let attempt = 0; attempt < 300; attempt++) {
      for (const maker of [portfolio, directional]) {
        const question = maker(randomInt)
        if (question.kind === 'number') expect(question.answer.num).toBeGreaterThanOrEqual(0)
      }
    }
  })
})
