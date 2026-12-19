import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract } from '../mentalMath/rational'
import { fraction, nonzero, num, numberQuestion, paren, pick, sum } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Math level 3: matrices, eigenvalues, SVD and PCA, and covariance matrices. */

type Matrix = number[][]

/** "rows (2, 1) and (3, −4)" or "rows (1, 0, 2), (0, 1, 1), and (2, 0, 1)". */
function rowsText(matrix: Matrix): string {
  const rows = matrix.map((row) => `(${row.map(num).join(', ')})`)
  return `rows ${rows.slice(0, -1).join(', ')}${rows.length > 2 ? ',' : ''} and ${rows[rows.length - 1]}`
}

function determinant2(matrix: Matrix): number {
  return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0]
}

function determinant3(m: Matrix): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  )
}

function smallMatrix(size: number, low: number, high: number, random: RandomInt): Matrix {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => random(low, high)))
}

/** A whole-number covariance that keeps the 2 × 2 matrix positive semidefinite: |c| ≤ √(Var X · Var Y). */
function validCovarianceFor(varX: number, varY: number, random: RandomInt): number {
  const limit = Math.floor(Math.sqrt(varX * varY))
  return random(-limit, limit)
}

// Matrices & linear systems

function determinant2x2(random: RandomInt): TestQuestion {
  const matrix = smallMatrix(2, -6, 9, random)
  const answer = determinant2(matrix)
  const [[a, b], [c, d]] = matrix
  return numberQuestion(
    'Matrices & linear systems',
    `A has ${rowsText(matrix)}. What is det(A)?`,
    answer,
    `ad − bc = ${num(a)} · ${paren(d)} − ${paren(b)} · ${paren(c)} = ${num(a * d)} − ${paren(b * c)} = ${num(answer)}.`,
  )
}

function determinant3x3(random: RandomInt): TestQuestion {
  const matrix = smallMatrix(3, -2, 3, random)
  const answer = determinant3(matrix)
  const [first] = matrix
  const minors = [0, 1, 2].map((column) => {
    const rest = matrix.slice(1).map((row) => row.filter((_, index) => index !== column))
    return determinant2(rest)
  })
  const termsText = minors.map((minor, column) => `${column === 1 ? '− ' : column === 2 ? '+ ' : ''}${paren(first[column])} · ${paren(minor)}`)
  return numberQuestion(
    'Matrices & linear systems',
    `A has ${rowsText(matrix)}. What is det(A)?`,
    answer,
    `Expand along the first row: ${termsText.join(' ')} = ${num(answer)}.`,
  )
}

function inverseEntry(random: RandomInt): TestQuestion {
  let matrix = smallMatrix(2, -5, 6, random)
  if (determinant2(matrix) === 0) matrix = [[matrix[0][0] + 1, matrix[0][1]], matrix[1]]
  if (determinant2(matrix) === 0) matrix = [[2, 1], [1, 1]]
  const det = determinant2(matrix)
  const [[a, b], [c, d]] = matrix
  const adjugate = [
    [d, -b],
    [-c, a],
  ]
  const row = random(0, 1)
  const column = random(0, 1)
  const answer = rational(adjugate[row][column], det)
  return numberQuestion(
    'Matrices & linear systems',
    `A has ${rowsText(matrix)}. What is the entry in row ${row + 1}, column ${column + 1} of A^{−1}?`,
    answer,
    `A^{−1} = (1/det A) times the matrix with ${rowsText(adjugate)}, and det A = ${num(det)}. ` +
      `So the entry is ${num(adjugate[row][column])}/${paren(det)} = ${fraction(answer)}.`,
  )
}

function productEntry(random: RandomInt): TestQuestion {
  const left = smallMatrix(2, -4, 5, random)
  const right = smallMatrix(2, -4, 5, random)
  const row = random(0, 1)
  const column = random(0, 1)
  const answer = left[row][0] * right[0][column] + left[row][1] * right[1][column]
  return numberQuestion(
    'Matrices & linear systems',
    `A has ${rowsText(left)}; B has ${rowsText(right)}. What is the entry in row ${row + 1}, column ${column + 1} of AB?`,
    answer,
    `Row ${row + 1} of A dotted with column ${column + 1} of B: ${num(left[row][0])} · ${paren(right[0][column])} + ` +
      `${paren(left[row][1])} · ${paren(right[1][column])} = ${num(answer)}.`,
  )
}

function solveSystem(random: RandomInt): TestQuestion {
  const solution = [nonzero(-5, 5, random), random(-5, 5)]
  let matrix = smallMatrix(2, -4, 5, random)
  if (determinant2(matrix) === 0) matrix = [[matrix[0][0] + 1, matrix[0][1]], matrix[1]]
  if (determinant2(matrix) === 0) matrix = [[1, 2], [3, 4]]
  const target = matrix.map((row) => row[0] * solution[0] + row[1] * solution[1])
  const which = random(0, 1)
  const det = determinant2(matrix)
  const replaced = matrix.map((row, index) => (which === 0 ? [target[index], row[1]] : [row[0], target[index]]))
  return numberQuestion(
    'Matrices & linear systems',
    `A has ${rowsText(matrix)} and b = (${target.map(num).join(', ')}). Solving Ax = b, what is x_{${which + 1}}?`,
    solution[which],
    `Cramer’s rule: replace column ${which + 1} of A with b to get ${rowsText(replaced)}, determinant ${num(determinant2(replaced))}; ` +
      `divide by det A = ${num(det)}: x_{${which + 1}} = ${num(solution[which])}.`,
  )
}

const RANK_CHOICES = ['1', '2', '3']

function rankQuestion(random: RandomInt): TestQuestion {
  const target = random(1, 3)
  const first = [nonzero(-3, 3, random), random(-3, 3), random(-3, 3)]
  let matrix: Matrix
  let reason: string
  if (target === 1) {
    const k = nonzero(-3, 3, random)
    const m = nonzero(-3, 3, random)
    matrix = [first, first.map((value) => k * value), first.map((value) => m * value)]
    reason = `Rows 2 and 3 are ${num(k)} and ${num(m)} times row 1, so only one row is independent.`
  } else if (target === 2) {
    let second = [random(-3, 3), nonzero(-3, 3, random), random(-3, 3)]
    // Keep row 2 from being a multiple of row 1.
    if (first[0] * second[1] === first[1] * second[0]) second = [second[0] + 1, second[1], second[2]]
    if (first[0] * second[1] === first[1] * second[0]) second = [0, 1, 0]
    const k = nonzero(-2, 2, random)
    matrix = [first, second, first.map((value, index) => value + k * second[index])]
    reason = `Row 3 = row 1 + ${paren(k)} · row 2, and rows 1 and 2 aren’t multiples of each other.`
  } else {
    matrix = [first, [random(-3, 3), random(-3, 3), random(-3, 3)], [random(-3, 3), random(-3, 3), random(-3, 3)]]
    if (determinant3(matrix) === 0) matrix = [[1, 2, 0], [0, 1, 3], [2, 0, 1]]
    reason = `det = ${num(determinant3(matrix))} ≠ 0, so all three rows are independent.`
  }
  return {
    kind: 'choice',
    topic: 'Matrices & linear systems',
    prompt: `What is the rank of the matrix with ${rowsText(matrix)}?`,
    choices: RANK_CHOICES,
    correctIndex: target - 1,
    explanation: reason,
  }
}

export const MATRIX_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'det(AB) equals',
    correct: 'det(A) · det(B)',
    wrong: ['det(A) + det(B)', 'det(A) · det(B) only if AB = BA', 'det(A + B)'],
    explanation: 'Determinants multiply: each measures how its matrix scales volume.',
  },
  {
    prompt: 'A square matrix A is invertible exactly when',
    correct: 'det(A) ≠ 0',
    wrong: ['All its entries are nonzero', 'It is symmetric', 'Its trace is nonzero'],
    explanation: 'A zero determinant means the columns are dependent and A squashes space flat.',
  },
  {
    prompt: '(AB)^{−1} equals',
    correct: 'B^{−1}A^{−1}',
    wrong: ['A^{−1}B^{−1}', '(BA)^{−1}A', '1/(AB)'],
    explanation: 'Undo the last operation first, like taking off socks after shoes.',
  },
  {
    prompt: 'For square matrices A and B, AB = BA',
    correct: 'Is not true in general',
    wrong: ['Always holds', 'Holds whenever both are invertible', 'Holds whenever both are nonzero'],
    explanation: 'Matrix multiplication composes transformations, and order matters.',
  },
  {
    prompt: 'A 5 × 5 matrix has rank 3. Its null space has dimension',
    correct: '2',
    wrong: ['3', '5', '0'],
    explanation: 'Rank–nullity: rank + nullity = number of columns, so 5 − 3 = 2.',
  },
]

export const MATRIX_LESSON: Lesson = {
  keyIdea: [
    String.raw`A matrix is a linear map: \(Ax\) mixes the entries of \(x\) by fixed weights. The product \(AB\) ` +
      String.raw`means “do \(B\), then \(A\)”, so each entry is a row of \(A\) dotted with a column of \(B\), and ` +
      String.raw`order matters: in general \(AB \neq BA\).`,
    String.raw`The determinant is the factor by which \(A\) scales area or volume. If it is zero, \(A\) squashes ` +
      String.raw`space flat, some nonzero \(x\) is sent to 0, and \(A\) has no inverse. If it isn’t, \(Ax = b\) has ` +
      String.raw`exactly one solution, \(x = A^{-1}b\).`,
    String.raw`Rank counts the independent rows (or, equally, columns): the number of dimensions \(A\) can reach. ` +
      'Rank plus the dimension of the null space equals the number of columns. When a square matrix is singular, ' +
      String.raw`\(Ax = b\) has either no solution or infinitely many, depending on whether \(b\) is one of the ` +
      String.raw`vectors \(A\) can reach.`,
  ],
  formulas: [
    String.raw`\det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc`,
    String.raw`\begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}`,
    String.raw`\det(AB) = \det A \cdot \det B`,
    String.raw`\operatorname{rank} A + \dim \operatorname{null} A = n`,
  ],
  example: {
    problem: String.raw`For which \(k\) does the system \(x + 2y = 3\), \(2x + 4y = k\) have a solution, and how many?`,
    steps: [
      String.raw`The matrix has rows \((1, 2)\) and \((2, 4)\), with determinant \(1 \cdot 4 - 2 \cdot 2 = 0\). So ` +
        'there is never exactly one solution.',
      'The second row is twice the first, so the rank is 1: the left sides can only make pairs whose second number ' +
        'is twice the first.',
      String.raw`Doubling the first equation gives \(2x + 4y = 6\). If \(k = 6\), the second equation says nothing ` +
        String.raw`new; for any other \(k\) it contradicts the first.`,
      String.raw`With \(k = 6\) there is one equation in two unknowns: a whole line of solutions, \(x = 3 - 2y\) ` +
        String.raw`for any \(y\).`,
    ],
    answer: String.raw`Only \(k = 6\), and then infinitely many (\(x = 3 - 2y\) for any \(y\))`,
  },
  trap:
    String.raw`Reaching for \(A^{-1}\) before checking the determinant. A singular matrix has no inverse, so ` +
    String.raw`compute \(\det A\) first. A determinant near zero is a warning too: the solution swings wildly ` +
    String.raw`when \(b\) changes a little.`,
}

// Eigenvalues & diagonalization

/** A 2 × 2 integer matrix with whole-number eigenvalues `first` and `second`. */
function matrixWithEigenvalues(first: number, second: number, random: RandomInt): Matrix {
  const trace = first + second
  const det = first * second
  const a = random(-3, 6)
  const d = trace - a
  // Need b · c = ad − det; take b from a small divisor of it.
  const product = a * d - det
  if (product === 0) return [[a, random(-3, 3)], [0, d]]
  const divisors = [1, 2, 3, -1, -2, -3].filter((value) => product % value === 0)
  const b = pick(divisors, random)
  return [
    [a, b],
    [product / b, d],
  ]
}

function largerEigenvalue(random: RandomInt): TestQuestion {
  const first = random(-4, 6)
  let second = random(-4, 5)
  if (second >= first) second++
  const matrix = matrixWithEigenvalues(first, second, random)
  const trace = matrix[0][0] + matrix[1][1]
  const det = determinant2(matrix)
  const answer = Math.max(first, second)
  return numberQuestion(
    'Eigenvalues & diagonalization',
    `A has ${rowsText(matrix)}. What is its larger eigenvalue?`,
    answer,
    `The characteristic polynomial is λ^{2} − (trace)λ + det = λ^{2} − ${paren(trace)}λ + ${paren(det)}, ` +
      `with roots ${num(Math.min(first, second))} and ${num(answer)}. The larger is ${num(answer)}.`,
  )
}

function traceAndDeterminant(random: RandomInt): TestQuestion {
  const matrix = smallMatrix(3, -3, 4, random)
  for (let row = 1; row < 3; row++) for (let column = 0; column < row; column++) matrix[row][column] = 0
  const askProduct = random(0, 1) === 0
  const diagonal = [matrix[0][0], matrix[1][1], matrix[2][2]]
  const answer = askProduct ? diagonal[0] * diagonal[1] * diagonal[2] : diagonal[0] + diagonal[1] + diagonal[2]
  return numberQuestion(
    'Eigenvalues & diagonalization',
    `A has ${rowsText(matrix)}. What is the ${askProduct ? 'product' : 'sum'} of its eigenvalues?`,
    answer,
    `A is upper triangular, so its eigenvalues are the diagonal ${diagonal.map(num).join(', ')}; ` +
      `their ${askProduct ? 'product (= det A)' : 'sum (= trace A)'} is ${num(answer)}.`,
  )
}

function eigenvaluePowers(random: RandomInt): TestQuestion {
  const first = nonzero(-3, 3, random)
  const second = pick([rational(1, 2), rational(-1, 2), rational(2)], random)
  const k = random(2, 4)
  const answer = add(rational(first ** k), rational(second.num ** k, second.den ** k))
  return numberQuestion(
    'Eigenvalues & diagonalization',
    `A 2 × 2 matrix A has eigenvalues ${num(first)} and ${fraction(second)}. What is the trace of A^{${k}}?`,
    answer,
    `A^{${k}} has eigenvalues ${paren(first)}^{${k}} and (${fraction(second)})^{${k}}, and the trace is their sum: ${fraction(answer)}.`,
  )
}

function shiftedEigenvalue(random: RandomInt): TestQuestion {
  const eigenvalue = nonzero(-6, 6, random)
  const kind = random(0, 2)
  if (kind === 0) {
    const shift = nonzero(-5, 5, random)
    const answer = eigenvalue + shift
    return numberQuestion(
      'Eigenvalues & diagonalization',
      `v is an eigenvector of A with eigenvalue ${num(eigenvalue)}. What is its eigenvalue for A ${shift < 0 ? '−' : '+'} ${Math.abs(shift)}I?`,
      answer,
      `(A + cI)v = Av + cv = (${num(eigenvalue)} + ${paren(shift)})v = ${num(answer)}v.`,
    )
  }
  if (kind === 1) {
    const answer = rational(1, eigenvalue)
    return numberQuestion(
      'Eigenvalues & diagonalization',
      `v is an eigenvector of the invertible matrix A with eigenvalue ${num(eigenvalue)}. What is its eigenvalue for A^{−1}?`,
      answer,
      `Av = λv gives v = λA^{−1}v, so A^{−1}v = (1/λ)v = ${fraction(answer)} v.`,
    )
  }
  const c = nonzero(-4, 4, random)
  const answer = eigenvalue * eigenvalue + c * eigenvalue
  return numberQuestion(
    'Eigenvalues & diagonalization',
    `v is an eigenvector of A with eigenvalue ${num(eigenvalue)}. What is its eigenvalue for A^{2} ${c < 0 ? '−' : '+'} ${Math.abs(c)}A?`,
    answer,
    `A^{2}v = λ^{2}v and Av = λv, so (A^{2} + cA)v = (${paren(eigenvalue)}^{2} + ${paren(c)} · ${paren(eigenvalue)})v = ${num(answer)}v.`,
  )
}

function eigenvectorCheck(random: RandomInt): TestQuestion {
  const eigenvalue = nonzero(-5, 6, random)
  const vector = [nonzero(-3, 3, random), nonzero(-3, 3, random)]
  // A = λI + (a matrix that sends v to 0): rows (p·v₂, −p·v₁) and (q·v₂, −q·v₁).
  const p = random(-2, 2)
  const q = random(-2, 2)
  const matrix = [
    [eigenvalue + p * vector[1], -p * vector[0]],
    [q * vector[1], eigenvalue - q * vector[0]],
  ]
  const image = [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1],
  ]
  return numberQuestion(
    'Eigenvalues & diagonalization',
    `A has ${rowsText(matrix)}, and v = (${vector.map(num).join(', ')}) is an eigenvector. What is its eigenvalue?`,
    eigenvalue,
    `Av = (${image.map(num).join(', ')}) = ${num(eigenvalue)} · (${vector.map(num).join(', ')}), so λ = ${num(eigenvalue)}.`,
  )
}

export const EIGENVALUE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A real symmetric matrix always has',
    correct: 'Real eigenvalues and orthogonal eigenvectors',
    wrong: ['Only positive eigenvalues', 'Complex eigenvalues', 'A zero eigenvalue'],
    explanation: 'The spectral theorem: it’s diagonalized by an orthogonal matrix. Covariance matrices are the key example.',
  },
  {
    prompt: 'The linear system x_{t+1} = Ax_{t} shrinks to 0 from any start exactly when',
    correct: 'Every eigenvalue has |λ| < 1',
    wrong: ['det(A) < 1', 'Every entry of A is below 1', 'trace(A) < 1'],
    explanation: 'Each eigen-direction is multiplied by λ every step, so all of them must shrink.',
  },
  {
    prompt: 'Every Markov transition matrix (rows adding to 1) has the eigenvalue',
    correct: '1',
    wrong: ['0', '−1', '1/2'],
    explanation: 'The all-ones vector satisfies P·1 = 1; the stationary distribution is the matching left eigenvector.',
  },
  {
    prompt: 'If A = PDP^{−1} with D diagonal, then A^{10} equals',
    correct: 'PD^{10}P^{−1}',
    wrong: ['P^{10}D^{10}P^{−10}', 'P^{10}DP^{−1}', 'D^{10}'],
    explanation: 'The P^{−1}P pairs cancel in between, and powering a diagonal matrix just powers its entries.',
  },
  {
    prompt: 'The determinant of a matrix equals',
    correct: 'The product of its eigenvalues',
    wrong: ['The sum of its eigenvalues', 'The largest eigenvalue', 'The number of eigenvalues'],
    explanation: 'And the trace is their sum, both counting multiplicity.',
  },
]

export const EIGENVALUE_LESSON: Lesson = {
  keyIdea: [
    String.raw`An eigenvector of \(A\) is a direction \(A\) only stretches: \(Av = \lambda v\), where the stretch ` +
      String.raw`factor \(\lambda\) is the eigenvalue. Find eigenvalues from \(\det(A - \lambda I) = 0\); for a ` +
      String.raw`2 × 2 matrix that is \(\lambda^2 - (\text{trace})\,\lambda + \det = 0\).`,
    'Two checks come free: the eigenvalues add up to the trace and multiply to the determinant. A triangular ' +
      'matrix shows its eigenvalues on the diagonal, and a real symmetric matrix always has real eigenvalues with ' +
      'perpendicular eigenvectors.',
    String.raw`Eigenvalues predict repetition. If \(A = PDP^{-1}\), then \(A^n = PD^nP^{-1}\): applying \(A\) over ` +
      String.raw`and over multiplies each eigen-direction by \(\lambda^n\). Directions with \(|\lambda| < 1\) die ` +
      'out and the largest eigenvalue takes over. That is how a Markov chain settles into its long-run ' +
      'distribution.',
  ],
  formulas: [
    String.raw`Av = \lambda v`,
    String.raw`\det(A - \lambda I) = 0`,
    String.raw`\lambda_1 + \lambda_2 = \operatorname{tr} A, \quad \lambda_1\lambda_2 = \det A`,
    String.raw`A^n = P D^n P^{-1}`,
  ],
  example: {
    problem:
      'A market is calm or volatile each day. A calm day is followed by another calm day with probability 0.9; a ' +
      'volatile day by another volatile day with probability 0.5. In the long run, what share of days are calm, ' +
      'and how fast does the chain forget how it started?',
    steps: [
      String.raw`The transition matrix has rows \((0.9, 0.1)\) for calm and \((0.5, 0.5)\) for volatile. Each row ` +
        'adds to 1, so 1 is an eigenvalue.',
      String.raw`The trace is \(0.9 + 0.5 = 1.4\), so the other eigenvalue is \(1.4 - 1 = 0.4\).`,
      String.raw`The long-run distribution \(\pi\) is the eigenvector for 1, with \(\pi P = \pi\). The flow from ` +
        String.raw`calm to volatile must balance the flow back: \(0.1\,\pi_{\text{calm}} = 0.5\,\pi_{\text{vol}}\).`,
      String.raw`So \(\pi_{\text{calm}} = 5\,\pi_{\text{vol}}\), and since the two add to 1, ` +
        String.raw`\(\pi = \left(\tfrac{5}{6}, \tfrac{1}{6}\right)\).`,
      String.raw`The second eigenvalue sets the speed: any gap from \(\pi\) shrinks by a factor of 0.4 each day, so ` +
        String.raw`after a week it is \(0.4^7 \approx 0.0016\) of what it was.`,
    ],
    answer: String.raw`\(\tfrac{5}{6}\) of days are calm, and the starting state fades by a factor of 0.4 a day`,
  },
  trap:
    String.raw`Assuming every matrix can be diagonalized, or that eigenvectors are always perpendicular. The ` +
    String.raw`matrix with rows \((1, 1)\) and \((0, 1)\) has only one eigen-direction, and a non-symmetric ` +
    'matrix’s eigenvectors are usually at an angle. Perpendicular eigenvectors are a perk of symmetric matrices, ' +
    'such as covariance matrices.',
}

// SVD & PCA

/** Pythagorean pairs, so column lengths are whole numbers. */
const PYTHAGOREAN: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
]

function singularValues(random: RandomInt): TestQuestion {
  if (random(0, 1) === 0) {
    const a = nonzero(-9, 9, random)
    const b = nonzero(-9, 9, random)
    const answer = Math.max(Math.abs(a), Math.abs(b))
    return numberQuestion(
      'SVD & PCA',
      `What is the largest singular value of the diagonal matrix with ${rowsText([
        [a, 0],
        [0, b],
      ])}?`,
      answer,
      `For a diagonal matrix the singular values are the absolute values of the diagonal entries: ${Math.abs(a)} and ${Math.abs(b)}. ` +
        `The largest is ${answer}.`,
    )
  }
  const [x, y, length] = pick(PYTHAGOREAN, random)
  const k = random(1, 3)
  // Columns (x, y) and k·(−y, x) are orthogonal, so the singular values are their lengths.
  const matrix = [
    [x, -k * y],
    [y, k * x],
  ]
  const answer = k * length
  return numberQuestion(
    'SVD & PCA',
    `A has ${rowsText(matrix)}. Its columns are orthogonal. What is its largest singular value?`,
    answer,
    `With orthogonal columns, AᵀA is diagonal with the squared column lengths, so the singular values are the lengths: ` +
      `${length} and ${k} · ${length} = ${answer}. The largest is ${answer}.`,
  )
}

function explainedVariance(random: RandomInt): TestQuestion {
  const eigenvalues = [random(8, 30), random(3, 8), random(1, 3), random(0, 2)].sort((a, b) => b - a)
  const total = eigenvalues.reduce((sum, value) => sum + value, 0)
  const components = random(1, 2)
  const kept = eigenvalues.slice(0, components).reduce((sum, value) => sum + value, 0)
  const answer = rational(kept, total)
  return numberQuestion(
    'SVD & PCA',
    `A covariance matrix has eigenvalues ${eigenvalues.join(', ')}. What fraction of the total variance is explained by the first ${components === 1 ? 'principal component' : `${components} principal components`}?`,
    answer,
    `Each component’s variance is its eigenvalue: ${eigenvalues.slice(0, components).join(' + ')} out of ${total} = ${fraction(answer)}.`,
  )
}

function componentsNeeded(random: RandomInt): TestQuestion {
  const eigenvalues = [random(20, 50), random(8, 20), random(3, 8), random(1, 3), 1].sort((a, b) => b - a)
  const total = eigenvalues.reduce((sum, value) => sum + value, 0)
  const threshold = pick([rational(1, 2), rational(3, 4), rational(9, 10)], random)
  let running = 0
  let needed = 0
  while (running * threshold.den < threshold.num * total) {
    running += eigenvalues[needed]
    needed++
  }
  return numberQuestion(
    'SVD & PCA',
    `A covariance matrix has eigenvalues ${eigenvalues.join(', ')}. How many principal components are needed to explain at least ${fraction(threshold)} of the variance?`,
    needed,
    `The total is ${total}. Adding the largest eigenvalues: ${eigenvalues.slice(0, needed).join(' + ')} = ${running}, ` +
      `the first sum reaching ${fraction(threshold)} of ${total}. So ${needed}.`,
  )
}

function truncationError(random: RandomInt): TestQuestion {
  const values = [random(10, 20), random(5, 9), random(2, 4), random(1, 2)].sort((a, b) => b - a)
  const rank = random(1, 3)
  const dropped = values.slice(rank)
  const answer = dropped.reduce((sum, value) => sum + value * value, 0)
  return numberQuestion(
    'SVD & PCA',
    `A matrix has singular values ${values.join(', ')}. What is the squared Frobenius error of its best rank-${rank} approximation?`,
    answer,
    `By Eckart–Young, the best rank-${rank} approximation keeps the top ${rank} singular values; the squared error is the sum of the dropped ` +
      `ones squared: ${dropped.map((value) => `${value}^{2}`).join(' + ')} = ${answer}.`,
  )
}

function directionalVariance(random: RandomInt): TestQuestion {
  const varX = random(1, 9)
  const varY = random(1, 9)
  const covariance = validCovarianceFor(varX, varY, random)
  const [x, y, length] = pick(PYTHAGOREAN.slice(0, 2), random)
  const u = rational(x, length)
  const v = rational(y, length)
  const answer = add(
    add(multiply(rational(varX), multiply(u, u)), multiply(rational(varY), multiply(v, v))),
    multiply(rational(2 * covariance), multiply(u, v)),
  )
  return numberQuestion(
    'SVD & PCA',
    `Data have covariance matrix with ${rowsText([
      [varX, covariance],
      [covariance, varY],
    ])}. What is the variance of the data projected onto the unit direction (${fraction(u)}, ${fraction(v)})?`,
    answer,
    `uᵀΣu = ${varX}(${fraction(u)})^{2} + ${varY}(${fraction(v)})^{2} + 2 · ${paren(covariance)} · ${fraction(u)} · ${fraction(v)} = ${fraction(answer)}.`,
  )
}

export const PCA_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'PCA on daily changes of the Treasury yield curve usually finds the top three components look like',
    correct: 'Level, slope, and curvature',
    wrong: ['Three individual maturities', 'Inflation, growth, and risk', 'Random noise'],
    explanation: 'Most curve moves are parallel shifts, then steepening/flattening, then a bend in the middle.',
  },
  {
    prompt: 'Which matrices have a singular value decomposition?',
    correct: 'Every real matrix, square or not',
    wrong: ['Only square matrices', 'Only symmetric matrices', 'Only invertible matrices'],
    explanation: 'A = UΣVᵀ always exists; that’s what makes SVD so widely useful.',
  },
  {
    prompt: 'Before running PCA on features measured in very different units, you should usually',
    correct: 'Standardize each feature',
    wrong: ['Sort the data', 'Square each feature', 'Remove the largest feature'],
    explanation: 'Otherwise the feature with the biggest numbers dominates the first component.',
  },
  {
    prompt: 'Principal components are',
    correct: 'Orthogonal directions, ordered by variance explained',
    wrong: ['The original features ranked by importance', 'Always aligned with the axes', 'Correlated with each other'],
    explanation: 'They’re the eigenvectors of the covariance matrix, and the projected scores are uncorrelated.',
  },
  {
    prompt: 'Singular values are always',
    correct: 'Nonnegative',
    wrong: ['Positive or negative', 'Equal to the eigenvalues', 'Integers'],
    explanation: 'They’re the square roots of the eigenvalues of AᵀA, which is positive semidefinite.',
  },
]

export const PCA_LESSON: Lesson = {
  keyIdea: [
    String.raw`Every matrix, square or not, factors as \(A = U\Sigma V^{\top}\): rotate, stretch along the axes, ` +
      'rotate again. The stretches are the singular values. They are never negative, and they are the square ' +
      String.raw`roots of the eigenvalues of \(A^{\top}A\).`,
    String.raw`PCA applies this to data. The principal components are the eigenvectors of the covariance matrix ` +
      String.raw`\(C\), ordered by eigenvalue, and each eigenvalue is the variance along its component. So the ` +
      String.raw`share of variance the top \(k\) components explain is their eigenvalues over the total.`,
    'Keeping only the top components gives the best low-rank summary of the data (Eckart–Young). In markets the ' +
      'first component is usually “everything moves together”: the market factor for stocks, or a parallel shift ' +
      'for a yield curve. Standardize the inputs first if they are in different units.',
  ],
  formulas: [
    String.raw`A = U \Sigma V^{\top}`,
    String.raw`\sigma_i(A) = \sqrt{\lambda_i\big(A^{\top}A\big)}`,
    String.raw`C\,v_i = \lambda_i v_i`,
    String.raw`\text{share explained by } k = \frac{\lambda_1 + \cdots + \lambda_k}{\lambda_1 + \cdots + \lambda_n}`,
  ],
  example: {
    problem:
      'Two stocks’ daily returns each have variance 3, and their covariance is 1 (in squared percent). Find the ' +
      'principal components and how much of the variance the first explains.',
    steps: [
      String.raw`The covariance matrix has rows \((3, 1)\) and \((1, 3)\). Its trace is 6 and its determinant ` +
        String.raw`\(9 - 1 = 8\).`,
      String.raw`The eigenvalues solve \(\lambda^2 - 6\lambda + 8 = 0\), so \(\lambda = 4\) and \(\lambda = 2\).`,
      String.raw`For 4: the matrix sends \((1, 1)\) to \((4, 4)\), so the first component is ` +
        String.raw`\(\tfrac{1}{\sqrt{2}}(1, 1)\), both stocks moving together.`,
      String.raw`For 2: it sends \((1, -1)\) to \((2, -2)\), so the second is \(\tfrac{1}{\sqrt{2}}(1, -1)\), one ` +
        'up and the other down.',
      String.raw`The first component explains \(\dfrac{4}{4 + 2} = \dfrac{2}{3}\) of the variance. The ` +
        'move-together direction wins because the stocks are positively correlated.',
    ],
    answer: String.raw`Along \((1, 1)\) with variance 4 and along \((1, -1)\) with variance 2; the first explains \(\tfrac{2}{3}\)`,
  },
  trap:
    String.raw`Confusing singular values with variances. For centered data \(X\) with \(n\) rows, ` +
    String.raw`\(C = \tfrac{1}{n}X^{\top}X\), so the variance along each component is a singular value of \(X\) ` +
    String.raw`squared and divided by \(n\), not the singular value itself.`,
}

// Covariance matrices

function portfolioVariance(random: RandomInt): TestQuestion {
  const weight = pick([rational(1, 2), rational(1, 4), rational(3, 4), rational(1, 3), rational(2, 3)], random)
  const other = subtract(rational(1), weight)
  const varA = random(1, 9) * 4
  const varB = random(1, 9) * 4
  const covariance = validCovarianceFor(varA, varB, random)
  const answer = sum([
    multiply(multiply(weight, weight), rational(varA)),
    multiply(multiply(other, other), rational(varB)),
    multiply(multiply(rational(2 * covariance), weight), other),
  ])
  return numberQuestion(
    'Covariance matrices',
    `A portfolio holds ${fraction(weight)} in asset A and ${fraction(other)} in asset B. The covariance matrix has ${rowsText([
      [varA, covariance],
      [covariance, varB],
    ])}. What is the portfolio variance wᵀΣw?`,
    answer,
    `w_{A}^{2}σ_{A}^{2} + w_{B}^{2}σ_{B}^{2} + 2w_{A}w_{B}Cov = (${fraction(weight)})^{2} · ${varA} + (${fraction(other)})^{2} · ${varB} + ` +
      `2 · ${fraction(weight)} · ${fraction(other)} · ${paren(covariance)} = ${fraction(answer)}.`,
  )
}

function validCovariance(random: RandomInt): TestQuestion {
  const varX = pick([1, 4, 9, 16, 25], random)
  const varY = pick([1, 4, 9, 16, 25], random)
  const limit = Math.sqrt(varX * varY)
  return numberQuestion(
    'Covariance matrices',
    `X has variance ${varX} and Y has variance ${varY}. What is the largest covariance they can have?`,
    limit,
    `The covariance matrix must be positive semidefinite: ${varX} · ${varY} − c^{2} ≥ 0, so c ≤ √${varX * varY} = ${limit} ` +
      `(correlation 1).`,
  )
}

function correlationFromMatrix(random: RandomInt): TestQuestion {
  const sdX = random(1, 6)
  const sdY = random(1, 6)
  const rho = pick([rational(1, 2), rational(-1, 2), rational(1, 3), rational(3, 4), rational(-1, 4)], random)
  const covariance = multiply(rho, rational(sdX * sdY))
  return numberQuestion(
    'Covariance matrices',
    `A covariance matrix has diagonal ${sdX * sdX} and ${sdY * sdY} and off-diagonal ${fraction(covariance)}. What is the correlation?`,
    rho,
    `ρ = Cov/(σ_{X}σ_{Y}) = ${fraction(covariance)}/(${sdX} · ${sdY}) = ${fraction(rho)}.`,
  )
}

function choleskyEntry(random: RandomInt): TestQuestion {
  const first = random(1, 5)
  const lower = random(-4, 4)
  const second = random(1, 4)
  // Σ = LLᵀ for L with rows (first, 0) and (lower, second).
  const sigma = [
    [first * first, first * lower],
    [first * lower, lower * lower + second * second],
  ]
  const askBottomRight = random(0, 1) === 0
  return numberQuestion(
    'Covariance matrices',
    `Σ has ${rowsText(sigma)}. In its Cholesky factor L (lower triangular, positive diagonal, Σ = LLᵀ), what is the ${askBottomRight ? 'bottom-right' : 'bottom-left'} entry?`,
    askBottomRight ? second : lower,
    askBottomRight
      ? `L₁₁ = √${first * first} = ${first}, L₂₁ = ${num(first * lower)}/${first} = ${num(lower)}, and L₂₂ = √(${lower * lower + second * second} − ${lower * lower}) = ${second}.`
      : `L₁₁ = √${first * first} = ${first}, and L₂₁ = Σ₂₁/L₁₁ = ${num(first * lower)}/${first} = ${num(lower)}.`,
  )
}

function sumDifferenceCovariance(random: RandomInt): TestQuestion {
  const varX = random(1, 20)
  const varY = random(1, 20)
  const answer = varX - varY
  return numberQuestion(
    'Covariance matrices',
    `Var(X) = ${varX} and Var(Y) = ${varY}. What is Cov(X + Y, X − Y)?`,
    answer,
    `Expand: Cov(X, X) − Cov(X, Y) + Cov(Y, X) − Cov(Y, Y) = Var(X) − Var(Y) = ${varX} − ${varY} = ${num(answer)}. ` +
      'The cross terms cancel whatever Cov(X, Y) is.',
  )
}

function correlatedNormals(random: RandomInt): TestQuestion {
  const [x, y, length] = pick(PYTHAGOREAN, random)
  const rho = rational(x, length)
  const answer = rational(y, length)
  return numberQuestion(
    'Covariance matrices',
    `Z₁ and Z₂ are independent standard normals. X = Z₁ and Y = ${fraction(rho)}Z₁ + cZ₂, with c > 0. What c makes Y standard normal with correlation ${fraction(rho)} to X?`,
    answer,
    `Var(Y) = (${fraction(rho)})^{2} + c^{2} = 1, so c = √(1 − ${x * x}/${length * length}) = ${fraction(answer)}. ` +
      'This is the 2 × 2 Cholesky recipe for simulating correlated normals.',
  )
}

export const COVARIANCE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Every covariance matrix is',
    correct: 'Symmetric and positive semidefinite',
    wrong: ['Diagonal', 'Invertible', 'Made of positive entries only'],
    explanation: 'wᵀΣw is the variance of a portfolio w, which can’t be negative.',
  },
  {
    prompt: 'The Cholesky decomposition Σ = LLᵀ is used in Monte Carlo to',
    correct: 'Turn independent normals Z into correlated ones LZ',
    wrong: ['Find Σ’s eigenvalues', 'Compute a portfolio’s expected return', 'Remove correlations from data'],
    explanation: 'Cov(LZ) = L·I·Lᵀ = Σ, exactly the target covariance.',
  },
  {
    prompt: 'A correlation matrix always has',
    correct: 'Ones on its diagonal',
    wrong: ['Zeros on its diagonal', 'Only positive entries', 'Determinant 1'],
    explanation: 'Every variable is perfectly correlated with itself.',
  },
  {
    prompt: 'Estimating a 500 × 500 covariance matrix from 250 days of returns gives a matrix that is',
    correct: 'Singular, so it needs shrinkage or a factor model',
    wrong: ['Perfectly accurate', 'Diagonal', 'Guaranteed invertible'],
    explanation: 'With fewer observations than assets the sample matrix has rank at most 250, which breaks naive mean–variance optimization.',
  },
]

/** The four Math level 3 skills' question pools. */
export const COVARIANCE_LESSON: Lesson = {
  keyIdea: [
    String.raw`A covariance matrix \(\Sigma\) holds each variance on its diagonal and each covariance off it. It is ` +
      String.raw`symmetric and positive semidefinite: \(w^{\top}\Sigma w\) is a variance, so it is never negative. ` +
      String.raw`That caps the off-diagonal: \(|\text{Cov}(X, Y)| \le \sigma_X\sigma_Y\), which is just ` +
      String.raw`\(|\rho| \le 1\).`,
    String.raw`A portfolio with weights \(w\) has variance \(w^{\top}\Sigma w\). For two assets that is two variance ` +
      String.raw`terms plus the cross term counted twice. Covariance is linear in each slot, so expand ` +
      String.raw`\(\text{Cov}(aX + bY,\ cX + dY)\) the way you would multiply out brackets.`,
    String.raw`To simulate correlated variables, factor \(\Sigma = LL^{\top}\) with \(L\) lower triangular ` +
      String.raw`(Cholesky) and set \(X = LZ\) for independent standard normals \(Z\). And distrust a matrix ` +
      'estimated from fewer days than assets: it is singular, and needs shrinking toward something simpler first.',
  ],
  formulas: [
    String.raw`\sigma_p^2 = w^{\top}\Sigma\,w`,
    String.raw`\sigma_p^2 = w_1^2\sigma_1^2 + w_2^2\sigma_2^2 + 2w_1w_2\,\rho\,\sigma_1\sigma_2`,
    String.raw`\rho = \frac{\text{Cov}(X, Y)}{\sigma_X\,\sigma_Y}`,
    String.raw`\Sigma = LL^{\top}`,
  ],
  example: {
    problem:
      'You hold $1 of stock A (volatility 20%) and hedge it with stock B (volatility 25%); their correlation is ' +
      '0.8. How many dollars of B should you short to make the position’s variance as small as possible, and what ' +
      'volatility is left?',
    steps: [
      String.raw`Shorting \(h\) dollars of B leaves \(A - hB\), with variance ` +
        String.raw`\(\sigma_A^2 - 2h\,\text{Cov} + h^2\sigma_B^2\).`,
      String.raw`The covariance is \(\rho\,\sigma_A\sigma_B = 0.8 \cdot 0.2 \cdot 0.25 = 0.04\), and ` +
        String.raw`\(\sigma_B^2 = 0.0625\).`,
      String.raw`Set the derivative in \(h\) to zero: \(2h\sigma_B^2 = 2\,\text{Cov}\), so ` +
        String.raw`\(h = \dfrac{0.04}{0.0625} = 0.64\).`,
      String.raw`The variance left is \(\sigma_A^2 - \dfrac{\text{Cov}^2}{\sigma_B^2} = 0.04 - 0.0256 = 0.0144\).`,
      String.raw`Its square root is 0.12: the hedge cuts volatility from 20% to 12%, the same as ` +
        String.raw`\(\sigma_A\sqrt{1 - \rho^2} = 0.2 \cdot 0.6\).`,
    ],
    answer: 'Short $0.64 of B; 12% volatility is left',
  },
  trap:
    'Adding volatilities instead of variances, or dropping the cross term. Two assets at 20% volatility with ' +
    String.raw`correlation 0.5, held half and half, give \(\sqrt{0.01 + 0.01 + 2 \cdot 0.25 \cdot 0.5 \cdot 0.04} ` +
    String.raw`\approx 17.3\%\), not 20%. Only at correlation 1 do volatilities add up.`,
}

export const MATRICES_POOL: QuestionPool = {
  generated: [determinant2x2, determinant3x3, inverseEntry, productEntry, solveSystem, rankQuestion],
  written: MATRIX_CONCEPTS,
}

export const EIGENVALUES_POOL: QuestionPool = {
  generated: [largerEigenvalue, traceAndDeterminant, eigenvaluePowers, shiftedEigenvalue, eigenvectorCheck],
  written: EIGENVALUE_CONCEPTS,
}

export const PCA_POOL: QuestionPool = {
  generated: [singularValues, explainedVariance, componentsNeeded, truncationError, directionalVariance],
  written: PCA_CONCEPTS,
}

export const COVARIANCE_POOL: QuestionPool = {
  generated: [portfolioVariance, validCovariance, correlationFromMatrix, choleskyEntry, sumDifferenceCovariance, correlatedNormals],
  written: COVARIANCE_CONCEPTS,
}
