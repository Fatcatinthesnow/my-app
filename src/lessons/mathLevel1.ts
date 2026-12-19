import type { RandomInt } from '../mentalMath/questions'
import { rational, toDecimalString } from '../mentalMath/rational'
import { coefficientOf, fraction, MINUS, nonzero, num, numberQuestion, paren, pick, terms, xPower } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Math level 1: algebra, exponents and logs, derivatives, and series. */

// Algebra

function linearEquation(random: RandomInt): TestQuestion {
  const x = nonzero(-9, 9, random)
  const a = random(2, 9)
  const b = nonzero(-20, 20, random)
  const c = a * x + b
  const step = b > 0 ? `Subtract ${b} from both sides` : `Add ${-b} to both sides`
  return numberQuestion(
    'Linear equations',
    `Solve for x: ${terms([[a, 'x'], [b, '']])} = ${num(c)}`,
    x,
    `${step}: ${a}x = ${num(c - b)}. Divide by ${a}: x = ${num(x)}.`,
  )
}

function linearBothSides(random: RandomInt): TestQuestion {
  const x = nonzero(-9, 9, random)
  const a = random(2, 9)
  let c = random(1, 8)
  if (c >= a) c++
  const b = random(-15, 15)
  const d = a * x + b - c * x
  return numberQuestion(
    'Linear equations',
    `Solve for x: ${terms([[a, 'x'], [b, '']])} = ${terms([[c, 'x'], [d, '']])}`,
    x,
    `Collect x on one side and numbers on the other: (${a} ${MINUS} ${c})x = ${num(d)} ${MINUS} ${paren(b)}, ` +
      `so ${terms([[a - c, 'x']])} = ${num(d - b)} and x = ${num(x)}.`,
  )
}

function linearSystem(random: RandomInt): TestQuestion {
  const x = random(-6, 6)
  const y = random(-6, 6)
  const a1 = random(1, 5)
  const b1 = nonzero(-5, 5, random)
  const a2 = random(1, 5)
  let b2 = nonzero(-5, 5, random)
  // Parallel lines have no single solution; flipping b2's sign always makes them cross.
  if (a1 * b2 === a2 * b1) b2 = -b2
  const c1 = a1 * x + b1 * y
  const c2 = a2 * x + b2 * y
  const first = `${terms([[a1, 'x'], [b1, 'y']])} = ${num(c1)}`
  const second = `${terms([[a2, 'x'], [b2, 'y']])} = ${num(c2)}`
  return numberQuestion(
    'Linear equations',
    `If ${first} and ${second}, what is x?`,
    x,
    `Eliminate y: multiply the first equation by ${paren(b2)} and the second by ${paren(b1)}, then subtract. ` +
      `That leaves (${a1}·${paren(b2)} ${MINUS} ${a2}·${paren(b1)})x = ${paren(c1)}·${paren(b2)} ${MINUS} ${paren(c2)}·${paren(b1)}, ` +
      `so ${terms([[a1 * b2 - a2 * b1, 'x']])} = ${num(c1 * b2 - c2 * b1)} and x = ${num(x)}. (Then y = ${num(y)}.)`,
  )
}

function factor(root: number): string {
  return root === 0 ? 'x' : `(x ${root > 0 ? MINUS : '+'} ${Math.abs(root)})`
}

function quadraticRoot(random: RandomInt): TestQuestion {
  const first = random(-9, 9)
  let second = random(-9, 8)
  if (second >= first) second++
  const [smaller, larger] = first < second ? [first, second] : [second, first]
  // A factor of plain x reads best first: x(x − 3) rather than (x − 3)x.
  const factored = larger === 0 ? factor(larger) + factor(smaller) : factor(smaller) + factor(larger)
  return numberQuestion(
    'Quadratics',
    `What is the larger solution of ${terms([[1, 'x^{2}'], [-(first + second), 'x'], [first * second, '']])} = 0?`,
    larger,
    `It factors as ${factored} = 0, so x = ${num(smaller)} or x = ${num(larger)}. The larger is ${num(larger)}.`,
  )
}

const SOLUTION_COUNTS = ['None', 'Exactly one', 'Two'] as const

function discriminant(random: RandomInt): TestQuestion {
  const solutions = random(0, 2)
  const a = random(1, 3)
  let b: number
  let c: number
  if (solutions === 2) {
    const first = random(-5, 5)
    let second = random(-5, 4)
    if (second >= first) second++
    b = -a * (first + second)
    c = a * first * second
  } else if (solutions === 1) {
    const root = random(-5, 5)
    b = -2 * a * root
    c = a * root * root
  } else {
    b = random(-6, 6)
    c = Math.floor((b * b) / (4 * a)) + random(1, 5)
  }
  const value = b * b - 4 * a * c
  const reading = ['negative, so there are none', 'zero, so there is exactly one', 'positive, so there are two'][solutions]
  return {
    kind: 'choice',
    topic: 'Quadratics',
    prompt: `How many real solutions does ${terms([[a, 'x^{2}'], [b, 'x'], [c, '']])} = 0 have?`,
    choices: [...SOLUTION_COUNTS],
    correctIndex: solutions,
    explanation: `The discriminant b^{2} ${MINUS} 4ac = ${paren(b)}^{2} ${MINUS} 4·${a}·${paren(c)} = ${num(value)} is ${reading}.`,
  }
}

export const ALGEBRA_LESSON: Lesson = {
  keyIdea: [
    'Solve a linear equation by doing the same thing to both sides until x stands alone: collect the x terms on one ' +
      'side and the numbers on the other, then divide.',
    'For two equations in two unknowns, eliminate: add or subtract multiples of the equations so one variable ' +
      'cancels, solve for the other, then substitute back.',
    String.raw`For a quadratic \(ax^2 + bx + c = 0\), factor when you can spot two numbers with the right product and ` +
      String.raw`sum; otherwise use the quadratic formula. The discriminant \(b^2 - 4ac\) tells you how many real ` +
      'solutions there are before you solve: positive means two, zero means one, negative means none.',
  ],
  formulas: [
    String.raw`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
    String.raw`x^2 - (r + s)\,x + rs = (x - r)(x - s)`,
    String.raw`\text{Discriminant: } b^2 - 4ac`,
  ],
  example: {
    problem: 'A rectangle is 3 cm longer than it is wide, and its area is 40 cm². How wide is it?',
    steps: [
      String.raw`Name the unknown: width \(w\), so the length is \(w + 3\) and the area is \(w(w + 3) = 40\).`,
      String.raw`Expand and move everything to one side: \(w^2 + 3w - 40 = 0\).`,
      String.raw`Factor: find two numbers with product \(-40\) and sum \(3\). That’s \(8\) and \(-5\), so ` +
        String.raw`\((w + 8)(w - 5) = 0\).`,
      String.raw`A product is zero only when a factor is, so \(w = 5\) or \(w = -8\). A width can’t be negative, so ` +
        String.raw`\(w = 5\).`,
      String.raw`Check: \(5 \times 8 = 40\). The discriminant \(9 + 160 = 169 = 13^2\) is a perfect square, which is ` +
        'why it factored with whole numbers.',
    ],
    answer: '5 cm (the rectangle is 5 by 8)',
  },
  trap:
    String.raw`Dividing both sides by something that could be zero, and losing a solution. From \(x^2 = 3x\), dividing ` +
    String.raw`by \(x\) gives \(x = 3\), but \(x = 0\) works too. Move everything to one side and factor instead: ` +
    String.raw`\(x(x - 3) = 0\), so \(x = 0\) or \(x = 3\).`,
}

function fractionalExponent(random: RandomInt): TestQuestion {
  const rootIndex = random(2, 3)
  const power = rootIndex === 2 ? pick([1, 3, -1], random) : pick([1, 2, -1, -2], random)
  // Keeps answers like 10^{3} out; cubes of roots above 5 are too big to work out by hand.
  const root = rootIndex === 2 && power !== 3 ? random(2, 10) : random(2, 5)
  const base = root ** rootIndex
  const answer = power > 0 ? rational(root ** power) : rational(1, root ** -power)
  const rootName = rootIndex === 2 ? 'square' : 'cube'
  return numberQuestion(
    'Exponents and logs',
    `Evaluate ${base}^{${num(power)}/${rootIndex}}.`,
    answer,
    `The ${rootName} root of ${base} is ${root}, so ${base}^{${num(power)}/${rootIndex}} = ` +
      (power === 1 ? `${root}.` : `${root}^{${num(power)}} = ${fraction(answer)}.`),
  )
}

function exponentRules(random: RandomInt): TestQuestion {
  const inner = random(2, 5)
  const outer = random(2, 4)
  const times = random(1, 9)
  const divided = random(1, 12)
  const answer = inner * outer + times - divided
  return numberQuestion(
    'Exponents and logs',
    `If (x^{${inner}})^{${outer}} · x^{${times}} ÷ x^{${divided}} = x^{n}, what is n?`,
    answer,
    `A power of a power multiplies exponents (${inner}·${outer} = ${inner * outer}), multiplying adds them, and dividing ` +
      `subtracts them: ${inner * outer} + ${times} ${MINUS} ${divided} = ${num(answer)}.`,
  )
}

const LOG_EXPONENT_RANGES: Record<number, [number, number]> = { 2: [-3, 8], 3: [-3, 5], 5: [-2, 4], 10: [-3, 6] }

function logEvaluate(random: RandomInt): TestQuestion {
  const base = pick([2, 3, 5, 10], random)
  const exponent = random(...LOG_EXPONENT_RANGES[base])
  const value =
    exponent >= 0
      ? String(base ** exponent)
      : base === 10
        ? toDecimalString(rational(1, 10 ** -exponent))
        : `1/${base ** -exponent}`
  return numberQuestion(
    'Exponents and logs',
    `Evaluate log_{${base}}(${value}).`,
    exponent,
    `${base}^{${num(exponent)}} = ${value}, so log_{${base}}(${value}) = ${num(exponent)}.`,
  )
}

/** Bases that are a product of two smaller numbers, so their logs add up to a whole number. */
const PRODUCT_BASES: [number, number, number][] = [
  [6, 2, 3],
  [10, 2, 5],
  [12, 3, 4],
  [15, 3, 5],
]

function logRules(random: RandomInt): TestQuestion {
  if (random(0, 1) === 0) {
    const [base, first, second] = pick(PRODUCT_BASES, random)
    const power = random(1, 3)
    return numberQuestion(
      'Exponents and logs',
      `Evaluate log_{${base}}(${first ** power}) + log_{${base}}(${second ** power}).`,
      power,
      `Adding logs multiplies their insides: ${first ** power} · ${second ** power} = ${base ** power} = ${base}^{${power}}, ` +
        `so the sum is ${power}.`,
    )
  }
  const odd = pick([3, 5, 7], random)
  const power = random(2, 6)
  return numberQuestion(
    'Exponents and logs',
    `Evaluate log_{2}(${odd * 2 ** power}) ${MINUS} log_{2}(${odd}).`,
    power,
    `Subtracting logs divides their insides: ${odd * 2 ** power} ÷ ${odd} = ${2 ** power} = 2^{${power}}, ` +
      `so the difference is ${power}.`,
  )
}

export const EXPONENT_LOG_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'For positive a and b, which expression equals log(ab)?',
    correct: 'log a + log b',
    wrong: ['log a · log b', `log a ${MINUS} log b`, 'a · log b'],
    explanation: 'Logs turn products into sums: log(ab) = log a + log b.',
  },
  {
    prompt: 'Which expression equals log(a^{n})?',
    correct: 'n · log a',
    wrong: ['(log a)^{n}', 'log a + n', 'a · log n'],
    explanation: 'The power rule for logs: log(a^{n}) = n · log a.',
  },
  {
    prompt: 'For any valid base b, what is log_{b}(1)?',
    correct: '0',
    wrong: ['1', 'b', 'It’s undefined'],
    explanation: 'b^{0} = 1 for every base, so log_{b}(1) = 0.',
  },
  {
    prompt: 'What is e^{ln 7}?',
    correct: '7',
    wrong: ['ln 7', 'e^{7}', '1/7'],
    explanation: 'e^{x} and ln x undo each other, so e^{ln 7} = 7.',
  },
  {
    prompt: `Which expression equals x^{${MINUS}1/2} (for x > 0)?`,
    correct: '1/√x',
    wrong: [`${MINUS}√x`, `${MINUS}x/2`, '√x/2'],
    explanation: 'A negative exponent means a reciprocal, and the power 1/2 is a square root: x^{−1/2} = 1/√x.',
  },
  {
    prompt: '2^{10} is closest to which of these?',
    correct: '1,000',
    wrong: ['100', '10,000', '100,000'],
    explanation: '2^{10} = 1,024 ≈ 10^{3}. Handy for estimates: 2^{20} ≈ a million and 2^{30} ≈ a billion.',
  },
  {
    prompt: 'As x gets very large, which of these grows fastest?',
    correct: '2^{x}',
    wrong: ['x^{10}', '1000x^{2}', 'log x'],
    explanation: 'Any exponential with a base above 1 eventually beats any polynomial, and polynomials beat logs.',
  },
  {
    prompt: 'Which expression equals ln(a) / ln(b)?',
    correct: 'log_{b}(a)',
    wrong: ['log_{a}(b)', `ln(a ${MINUS} b)`, 'ln(a/b)'],
    explanation: 'This is the change-of-base rule: log_{b}(a) = ln a / ln b.',
  },
  {
    prompt: 'If 10^{x} = 5, then x is between',
    correct: '0 and 1',
    wrong: ['1 and 2', '4 and 5', '5 and 10'],
    explanation: '10^{0} = 1 and 10^{1} = 10, and 5 is between them, so 0 < x < 1. (x = log_{10} 5 ≈ 0.70.)',
  },
]

export const EXPONENT_LOG_LESSON: Lesson = {
  keyIdea: [
    'Exponents count repeated multiplication, and their rules follow from that: multiplying powers of the same base ' +
      String.raw`adds the exponents, a power of a power multiplies them, and dividing subtracts. A negative exponent ` +
      String.raw`means one over, and a fractional exponent means a root: \(a^{m/n}\) is the nth root of \(a\), raised ` +
      String.raw`to the \(m\).`,
    String.raw`A logarithm asks “what power?”: \(\log_b x\) is the exponent that turns \(b\) into \(x\), so ` +
      String.raw`\(\log_2 8 = 3\). Since logs are exponents, they turn products into sums and powers into multiples, ` +
      'which is why traders add log returns instead of multiplying growth factors.',
    'To evaluate a log, write the number as a power of the base. If the bases don’t match, change base: any log is ' +
      'a ratio of natural logs.',
  ],
  formulas: [
    String.raw`a^m \cdot a^n = a^{m+n}`,
    String.raw`(a^m)^n = a^{mn}`,
    String.raw`a^{m/n} = \left(\sqrt[n]{a}\right)^m`,
    String.raw`\log_b(xy) = \log_b x + \log_b y`,
    String.raw`\log_b x = \frac{\ln x}{\ln b}`,
  ],
  example: {
    problem: String.raw`Evaluate \(\log_4 32 + 8^{-2/3}\).`,
    steps: [
      String.raw`Everything here is a power of 2, so rewrite it that way: \(4 = 2^2\), \(32 = 2^5\), \(8 = 2^3\).`,
      String.raw`\(\log_4 32\) asks what power of 4 gives 32: \((2^2)^x = 2^5\), so \(2x = 5\) and \(x = \dfrac{5}{2}\).`,
      String.raw`\(8^{-2/3} = (2^3)^{-2/3} = 2^{-2} = \dfrac{1}{4}\).`,
      String.raw`Add: \(\dfrac{5}{2} + \dfrac{1}{4} = \dfrac{11}{4}\).`,
      String.raw`Check with change of base: \(\log_4 32 = \dfrac{\ln 32}{\ln 4} = \dfrac{5 \ln 2}{2 \ln 2} = \dfrac{5}{2}\).`,
    ],
    answer: String.raw`\(\dfrac{11}{4}\)`,
  },
  trap:
    String.raw`Inventing a log rule for sums. \(\log(a + b)\) is not \(\log a + \log b\); that rule is for products. ` +
    String.raw`For example \(\log_{10}(10 + 10) = \log_{10} 20 \approx 1.30\), not \(1 + 1 = 2\). Logs only simplify ` +
    'products, quotients, and powers.',
}

// Calculus

function powerRule(random: RandomInt): TestQuestion {
  const high = random(3, 5)
  const low = random(1, 2)
  const a = nonzero(-4, 4, random)
  const b = nonzero(-6, 6, random)
  const c = random(-9, 9)
  const k = high === 5 ? random(-2, 2) : random(-3, 3)
  const first = a * high * k ** (high - 1)
  const second = b * low * k ** (low - 1)
  const derivative = terms([
    [a * high, xPower(high - 1)],
    [b * low, xPower(low - 1)],
  ])
  return numberQuestion(
    'Derivative rules',
    `If f(x) = ${terms([[a, xPower(high)], [b, xPower(low)], [c, '']])}, what is f′(${num(k)})?`,
    first + second,
    `Power rule: f′(x) = ${derivative}. At x = ${num(k)}: ${num(first)} ${second < 0 ? MINUS : '+'} ${Math.abs(second)} = ${num(first + second)}.`,
  )
}

function rootOrReciprocal(random: RandomInt): TestQuestion {
  if (random(0, 1) === 0) {
    const a = nonzero(-6, 6, random)
    const k = random(1, 5)
    const answer = rational(-a, k * k)
    return numberQuestion(
      'Derivative rules',
      `If f(x) = ${num(a)}/x, what is f′(${k})?`,
      answer,
      `Write f(x) = ${coefficientOf(a)}x^{${MINUS}1}. Then f′(x) = ${coefficientOf(-a)}x^{${MINUS}2} = ${num(-a)}/x^{2}, ` +
        `so f′(${k}) = ${num(-a)}/${k * k} = ${fraction(answer)}.`,
    )
  }
  const a = random(1, 8)
  const root = random(1, 5)
  const answer = rational(a, 2 * root)
  return numberQuestion(
    'Derivative rules',
    `If f(x) = ${coefficientOf(a)}√x, what is f′(${root * root})?`,
    answer,
    `Write f(x) = ${coefficientOf(a)}x^{1/2}. Then f′(x) = ${a}·(1/2)x^{${MINUS}1/2} = ${a}/(2√x), ` +
      `so f′(${root * root}) = ${a}/(2·${root}) = ${fraction(answer)}.`,
  )
}

function productRule(random: RandomInt): TestQuestion {
  const p = nonzero(-5, 5, random)
  const q = nonzero(-5, 5, random)
  const k = random(-3, 3)
  const left = 2 * k * (k + q)
  const right = k * k + p
  const square = terms([
    [1, 'x^{2}'],
    [p, ''],
  ])
  const linear = terms([
    [1, 'x'],
    [q, ''],
  ])
  return numberQuestion(
    'Derivative rules',
    `If f(x) = (${square})(${linear}), what is f′(${num(k)})?`,
    left + right,
    `Product rule: f′(x) = 2x·(${linear}) + (${square})·1. At x = ${num(k)}: ${num(left)} + ${paren(right)} = ${num(left + right)}.`,
  )
}

/** "^{3}" for powers above 1, nothing for a first power. */
function powerSuffix(power: number): string {
  return power > 1 ? `^{${power}}` : ''
}

function chainRule(random: RandomInt): TestQuestion {
  const power = random(2, 4)
  const a = pick([2, 3, 4, -2, -3], random)
  const k = random(-2, 2)
  const inside = power === 4 ? nonzero(-2, 2, random) : nonzero(-3, 3, random)
  const b = inside - a * k
  const insideText = terms([
    [a, 'x'],
    [b, ''],
  ])
  const answer = power * inside ** (power - 1) * a
  return numberQuestion(
    'Derivative rules',
    `If f(x) = (${insideText})^{${power}}, what is f′(${num(k)})?`,
    answer,
    `Chain rule: f′(x) = ${power}(${insideText})${powerSuffix(power - 1)}·${paren(a)}. At x = ${num(k)} the inside is ` +
      `${num(inside)}, so f′(${num(k)}) = ${power}·${paren(inside)}${powerSuffix(power - 1)}·${paren(a)} = ${num(answer)}.`,
  )
}

function expLogDerivative(random: RandomInt): TestQuestion {
  const variant = random(0, 2)
  if (variant === 0) {
    const a = random(1, 5)
    const c = nonzero(-4, 4, random)
    const exponent = `${coefficientOf(c)}x`
    return numberQuestion(
      'Derivative rules',
      `If f(x) = ${coefficientOf(a)}e^{${exponent}}, what is f′(0)?`,
      a * c,
      `Chain rule: f′(x) = ${a}·${paren(c)}·e^{${exponent}}, and e^{0} = 1, so f′(0) = ${num(a * c)}.`,
    )
  }
  const k = random(1, 6)
  if (variant === 1) {
    const a = random(1, 6)
    const c = random(2, 9)
    const answer = rational(a, k)
    return numberQuestion(
      'Derivative rules',
      `If f(x) = ${coefficientOf(a)}ln(${c}x), what is f′(${k})?`,
      answer,
      `ln(${c}x) = ln ${c} + ln x, and ln ${c} is a constant, so f′(x) = ${a}/x and f′(${k}) = ${fraction(answer)}.`,
    )
  }
  const power = random(2, 6)
  const answer = rational(power, k)
  return numberQuestion(
    'Derivative rules',
    `If f(x) = ln(x^{${power}}) for x > 0, what is f′(${k})?`,
    answer,
    `ln(x^{${power}}) = ${power} ln x, so f′(x) = ${power}/x and f′(${k}) = ${fraction(answer)}.`,
  )
}

function tangentLine(random: RandomInt): TestQuestion {
  const b = random(-6, 6)
  const c = random(-9, 9)
  const k = nonzero(-4, 4, random)
  const slope = 2 * k + b
  const height = k * k + b * k + c
  const intercept = height - slope * k
  return numberQuestion(
    'Using derivatives',
    `The tangent line to f(x) = ${terms([[1, 'x^{2}'], [b, 'x'], [c, '']])} at x = ${num(k)} is y = mx + d. What is d?`,
    intercept,
    `f′(x) = ${terms([[2, 'x'], [b, '']])}, so the slope is m = f′(${num(k)}) = ${num(slope)}. The line passes through ` +
      `(${num(k)}, ${num(height)}), so d = ${num(height)} ${MINUS} ${paren(slope)}·${paren(k)} = ${num(intercept)}.`,
  )
}

function criticalPoint(random: RandomInt): TestQuestion {
  const a = pick([1, 2, 3, -1, -2, -3], random)
  const vertex = random(-6, 6)
  const b = -2 * a * vertex
  const c = random(-9, 9)
  const extreme = a > 0 ? 'minimum' : 'maximum'
  const shape = a > 0 ? 'positive, so the parabola opens up' : 'negative, so the parabola opens down'
  return numberQuestion(
    'Using derivatives',
    `At what x does f(x) = ${terms([[a, 'x^{2}'], [b, 'x'], [c, '']])} reach its ${extreme}?`,
    vertex,
    `Set f′(x) = ${terms([[2 * a, 'x'], [b, '']])} = 0 to get x = ${num(vertex)}. The x^{2} coefficient is ${shape}, ` +
      `so that’s the ${extreme}.`,
  )
}

function secondDerivative(random: RandomInt): TestQuestion {
  const a = nonzero(-3, 3, random)
  const b = random(-5, 5)
  const c = random(-9, 9)
  const k = random(-3, 3)
  const answer = 6 * a * k + 2 * b
  return numberQuestion(
    'Using derivatives',
    `If f(x) = ${terms([[a, 'x^{3}'], [b, 'x^{2}'], [c, 'x']])}, what is f″(${num(k)})?`,
    answer,
    `f′(x) = ${terms([[3 * a, 'x^{2}'], [2 * b, 'x'], [c, '']])} and f″(x) = ${terms([[6 * a, 'x'], [2 * b, '']])}, ` +
      `so f″(${num(k)}) = ${num(answer)}.`,
  )
}

export const DERIVATIVE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'What does f′(a) tell you about f?',
    correct: 'The slope of the tangent line at x = a',
    wrong: ['The area under f from 0 to a', 'The value of f at x = a', 'The average value of f from 0 to a'],
    explanation: 'The derivative is the instantaneous rate of change: the slope of the tangent line at that point.',
  },
  {
    prompt: 'If f′(a) = 0 and f″(a) > 0, then at x = a, f has',
    correct: 'A local minimum',
    wrong: ['A local maximum', 'An inflection point', 'A vertical asymptote'],
    explanation: 'A flat tangent (f′ = 0) where the graph curves upward (f″ > 0) is the bottom of a valley.',
  },
  {
    prompt: 'What is the derivative of ln x?',
    correct: '1/x',
    wrong: ['ln x', 'e^{x}', `x ln x ${MINUS} x`],
    explanation: 'd/dx ln x = 1/x for x > 0. (x ln x − x is the antiderivative of ln x, not its derivative.)',
  },
  {
    prompt: 'What is the derivative of e^{3x}?',
    correct: '3e^{3x}',
    wrong: ['e^{3x}', `3xe^{3x${MINUS}1}`, 'e^{3x}/3'],
    explanation: 'Chain rule: the derivative of e^{u} is e^{u}·u′, and here u′ = 3.',
  },
  {
    prompt: 'The chain rule says the derivative of f(g(x)) is',
    correct: 'f′(g(x)) · g′(x)',
    wrong: ['f′(x) · g′(x)', 'f′(g′(x))', 'f(g′(x)) · g(x)'],
    explanation: 'Differentiate the outside function at the inside, then multiply by the derivative of the inside.',
  },
  {
    prompt: 'The product rule says the derivative of f(x)·g(x) is',
    correct: 'f′g + fg′',
    wrong: ['f′g′', `f′g ${MINUS} fg′`, `(f′g ${MINUS} fg′)/g^{2}`],
    explanation: '(fg)′ = f′g + fg′. The one with a minus over g^{2} is the quotient rule, for f/g.',
  },
  {
    prompt: 'If x(t) is an object’s position at time t, what is x″(t)?',
    correct: 'Its acceleration',
    wrong: ['Its velocity', 'The total distance it has traveled', 'Its average speed'],
    explanation: 'x′(t) is velocity, and the derivative of velocity, x″(t), is acceleration.',
  },
  {
    prompt: 'If f″(x) < 0 on an interval, then on that interval the graph of f is',
    correct: 'Concave down (curved like ∩)',
    wrong: ['Concave up (curved like ∪)', 'Decreasing', 'Below the x-axis'],
    explanation: 'f″ < 0 means the slope is shrinking, so the graph bends downward; f itself can still be rising.',
  },
  {
    prompt: 'If f′(x) > 0 for every x in an interval, then on that interval f is',
    correct: 'Increasing',
    wrong: ['Decreasing', 'Concave up', 'Positive'],
    explanation: 'A positive slope everywhere means f goes up as x goes right. It says nothing about f’s sign or curvature.',
  },
]

export const DERIVATIVE_LESSON: Lesson = {
  keyIdea: [
    String.raw`The derivative \(f'(x)\) is the slope of \(f\) at \(x\): how fast \(f\) changes per unit of \(x\). ` +
      'Positive means rising, negative means falling, and zero is a flat spot that may be a maximum or minimum.',
    String.raw`Build derivatives from a few rules: the power rule for \(x^n\); \(e^x\) is its own derivative; \(\ln x\) ` +
      'has derivative one over x. Products use the product rule. A function inside another uses the chain rule: the ' +
      'derivative of the outside, with the inside left alone, times the derivative of the inside.',
    String.raw`To find a maximum or minimum, set \(f'(x) = 0\) and solve. The second derivative says which: ` +
      String.raw`\(f'' > 0\) means curving up (a minimum) and \(f'' < 0\) means curving down (a maximum).`,
  ],
  formulas: [
    String.raw`\frac{d}{dx}\,x^n = n\,x^{n-1}`,
    String.raw`\frac{d}{dx}\,e^x = e^x, \qquad \frac{d}{dx}\,\ln x = \frac{1}{x}`,
    String.raw`(fg)' = f'g + fg'`,
    String.raw`\big(f(g(x))\big)' = f'(g(x))\,g'(x)`,
  ],
  example: {
    problem: String.raw`Where does \(f(x) = x e^{-x}\) reach its maximum, and what is the maximum value?`,
    steps: [
      String.raw`It’s a product of \(x\) and \(e^{-x}\), and \(e^{-x}\) needs the chain rule: its derivative is ` +
        String.raw`\(e^{-x} \cdot (-1) = -e^{-x}\).`,
      String.raw`Product rule: \(f'(x) = 1 \cdot e^{-x} + x \cdot (-e^{-x}) = (1 - x)\,e^{-x}\).`,
      String.raw`Set it to zero. \(e^{-x}\) is never zero, so \(1 - x = 0\) and \(x = 1\).`,
      String.raw`Check it’s a maximum: \(f''(x) = -e^{-x} - (1 - x)\,e^{-x} = (x - 2)\,e^{-x}\), and ` +
        String.raw`\(f''(1) = -e^{-1} < 0\), so the curve bends down there.`,
      String.raw`The value: \(f(1) = 1 \cdot e^{-1} = \dfrac{1}{e} \approx 0.37\).`,
    ],
    answer: String.raw`At \(x = 1\), where \(f(1) = \dfrac{1}{e} \approx 0.37\)`,
  },
  trap:
    String.raw`Forgetting the inside derivative in the chain rule. The derivative of \((3x + 1)^4\) is ` +
    String.raw`\(4(3x + 1)^3 \cdot 3 = 12(3x + 1)^3\), not \(4(3x + 1)^3\). Whenever anything other than plain \(x\) ` +
    'sits inside, multiply by its derivative.',
}

// Sequences and series

function arithmeticTerm(random: RandomInt): TestQuestion {
  const first = random(-10, 20)
  const step = nonzero(-6, 9, random)
  const position = random(10, 40)
  const answer = first + (position - 1) * step
  const opening = [0, 1, 2].map((index) => num(first + index * step)).join(', ')
  return numberQuestion(
    'Sequences and series',
    `An arithmetic sequence begins ${opening}, … What is term number ${position}?`,
    answer,
    `Each term adds ${num(step)}, so term ${position} is ${num(first)} + (${position} ${MINUS} 1)·${paren(step)} = ${num(answer)}.`,
  )
}

function arithmeticSum(random: RandomInt): TestQuestion {
  const first = random(1, 9)
  const step = random(2, 6)
  const count = random(8, 25)
  const last = first + (count - 1) * step
  const answer = (count * (first + last)) / 2
  return numberQuestion(
    'Sequences and series',
    `What is ${first} + ${first + step} + ${first + 2 * step} + … + ${last}?`,
    answer,
    `There are (${last} ${MINUS} ${first})/${step} + 1 = ${count} terms. Pairing the first and last terms, the sum is ` +
      `${count}·(${first} + ${last})/2 = ${answer}.`,
  )
}

function geometricFinite(random: RandomInt): TestQuestion {
  const first = random(1, 5)
  const ratio = random(2, 3)
  const count = ratio === 2 ? random(5, 8) : random(4, 6)
  const answer = (first * (ratio ** count - 1)) / (ratio - 1)
  return numberQuestion(
    'Sequences and series',
    `What is ${first} + ${first * ratio} + ${first * ratio ** 2} + … + ${first * ratio ** (count - 1)}?`,
    answer,
    `It’s geometric with ratio ${ratio} and ${count} terms, so the sum is ${first}·(${ratio}^{${count}} ${MINUS} 1)/(${ratio} ${MINUS} 1) = ${answer}.`,
  )
}

/** Ratios with |r| < 1, as [numerator, denominator]. */
const SHRINKING_RATIOS: [number, number][] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [-1, 2],
  [-1, 3],
]

function geometricInfinite(random: RandomInt): TestQuestion {
  const first = random(1, 12)
  const [top, bottom] = pick(SHRINKING_RATIOS, random)
  const ratio = rational(top, bottom)
  const terms = [0, 1, 2].map((power) => fraction(rational(first * top ** power, bottom ** power)))
  const answer = rational(first * bottom, bottom - top)
  return numberQuestion(
    'Sequences and series',
    `What is the sum of the infinite series ${terms[0]} + ${terms[1]} + ${terms[2]} + …?`.replace(/\+ −/g, `${MINUS} `),
    answer,
    `It’s geometric with ratio ${fraction(ratio)}, and |r| < 1, so the sum is ${first}/(1 ${MINUS} ${top < 0 ? `(${fraction(ratio)})` : fraction(ratio)}) = ${fraction(answer)}.`,
  )
}

function telescoping(random: RandomInt): TestQuestion {
  const last = random(5, 50)
  const answer = rational(last, last + 1)
  return numberQuestion(
    'Sequences and series',
    `What is 1/(1·2) + 1/(2·3) + 1/(3·4) + … + 1/(${last}·${last + 1})?`,
    answer,
    `Each term is 1/k ${MINUS} 1/(k + 1), so almost everything cancels, leaving 1 ${MINUS} 1/${last + 1} = ${fraction(answer)}.`,
  )
}

export const SERIES_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Does the harmonic series 1 + 1/2 + 1/3 + 1/4 + … converge?',
    correct: 'No, it grows without bound',
    wrong: ['Yes, to 2', 'Yes, to ln 2', 'Yes, to π^{2}/6'],
    explanation: 'It diverges, slowly: the first n terms add up to about ln n. (π^{2}/6 is the sum of 1/n^{2}.)',
  },
  {
    prompt: 'What is 1 + 1/4 + 1/9 + 1/16 + …, the sum of 1/n^{2}?',
    correct: 'π^{2}/6',
    wrong: ['2', 'e', 'It diverges'],
    explanation: 'This is the Basel problem, solved by Euler: the sum is π^{2}/6 ≈ 1.645.',
  },
  {
    prompt: 'A geometric series a + ar + ar^{2} + … (with a ≠ 0) converges exactly when',
    correct: '|r| < 1',
    wrong: ['r < 1', '|r| ≤ 1', 'a < 1'],
    explanation: 'If |r| ≥ 1 the terms never shrink to 0. Note r = −2 is less than 1 but the series still diverges.',
  },
  {
    prompt: 'What does 0.999… (nines forever) equal?',
    correct: '1',
    wrong: ['Slightly less than 1', '0.9', 'It isn’t a real number'],
    explanation: '0.999… = 9/10 + 9/100 + … is geometric: (9/10)/(1 − 1/10) = 1.',
  },
  {
    prompt: 'What is 1 − 1/2 + 1/3 − 1/4 + …?',
    correct: 'ln 2',
    wrong: ['0', '1/2', 'It diverges'],
    explanation: 'The alternating harmonic series converges to ln 2 ≈ 0.693: it’s the Taylor series of ln(1 + x) at x = 1.',
  },
  {
    prompt: 'What is 1 + 2 + 3 + … + 100?',
    correct: '5050',
    wrong: ['5000', '10,100', '4950'],
    explanation: 'Pair 1 + 100, 2 + 99, and so on: 50 pairs of 101 make 5050, which is n(n + 1)/2.',
  },
  {
    prompt: 'If the terms of a series shrink to 0, the series',
    correct: 'Might converge or diverge',
    wrong: ['Always converges', 'Always diverges', 'Converges to 0'],
    explanation: 'Shrinking terms are needed but not enough: 1/n shrinks to 0, yet its series diverges.',
  },
]

export const SERIES_LESSON: Lesson = {
  keyIdea: [
    String.raw`An arithmetic sequence adds the same step \(d\) each time; a geometric one multiplies by the same ratio ` +
      String.raw`\(r\). An arithmetic sum is the number of terms times the average of the first and last term, since ` +
      'pairing them from both ends gives equal sums.',
    'For a geometric sum, multiply it by r and subtract: almost everything cancels. An infinite geometric series ' +
      String.raw`converges exactly when \(|r| < 1\).`,
    'Telescoping series cancel too: rewrite each term as a difference, and only the two ends survive. Geometric ' +
      'series hide inside many probability puzzles, wherever something can repeat with the same chance each round.',
  ],
  formulas: [
    String.raw`a_n = a_1 + (n - 1)\,d`,
    String.raw`a_1 + \cdots + a_n = n \cdot \frac{a_1 + a_n}{2}`,
    String.raw`a + ar + \cdots + ar^{n-1} = a\,\frac{1 - r^n}{1 - r}`,
    String.raw`a + ar + ar^2 + \cdots = \frac{a}{1 - r} \quad (|r| < 1)`,
  ],
  example: {
    problem:
      'You and a friend take turns flipping a fair coin, you first. The first to flip heads wins. What is your ' +
      'chance of winning?',
    steps: [
      String.raw`You win on your first flip, or on your second (after two tails), or your third, and so on: ` +
        String.raw`\(P = \dfrac{1}{2} + \left(\dfrac{1}{2}\right)^2 \dfrac{1}{2} + \left(\dfrac{1}{2}\right)^4 \dfrac{1}{2} + \cdots\)`,
      String.raw`That’s geometric: the first term is \(a = \dfrac{1}{2}\), and each term is the last times ` +
        String.raw`\(r = \dfrac{1}{4}\), for two more tails.`,
      String.raw`Since \(|r| < 1\), it converges: \(P = \dfrac{a}{1 - r} = \dfrac{1/2}{3/4} = \dfrac{2}{3}\).`,
      String.raw`Check another way: after your first tail, your friend is exactly where you started, so their chance is ` +
        String.raw`half of yours. \(p + \dfrac{p}{2} = 1\) gives \(p = \dfrac{2}{3}\) again.`,
    ],
    answer: String.raw`\(\dfrac{2}{3}\)`,
  },
  trap:
    String.raw`Using \(\dfrac{a}{1 - r}\) without checking \(|r| < 1\). For \(1 + 2 + 4 + \cdots\) it gives ` +
    String.raw`\(\dfrac{1}{1 - 2} = -1\), which is nonsense: the sum grows forever. Shrinking terms aren’t enough ` +
    String.raw`either: \(1 + \dfrac{1}{2} + \dfrac{1}{3} + \cdots\) also grows without bound.`,
}

/** The four Math level 1 skills' question pools. */
export const ALGEBRA_POOL: QuestionPool = {
  generated: [linearEquation, linearBothSides, linearSystem, quadraticRoot, discriminant],
  written: [],
}

export const EXPONENT_LOG_POOL: QuestionPool = {
  generated: [fractionalExponent, exponentRules, logEvaluate, logRules],
  written: EXPONENT_LOG_CONCEPTS,
}

export const DERIVATIVE_POOL: QuestionPool = {
  generated: [
    powerRule,
    rootOrReciprocal,
    productRule,
    chainRule,
    expLogDerivative,
    tangentLine,
    criticalPoint,
    secondDerivative,
  ],
  written: DERIVATIVE_CONCEPTS,
}

export const SERIES_POOL: QuestionPool = {
  generated: [arithmeticTerm, arithmeticSum, geometricFinite, geometricInfinite, telescoping],
  written: SERIES_CONCEPTS,
}
