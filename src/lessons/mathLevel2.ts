import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, factorial, fraction, nonzero, num, numberQuestion, ONE, paren, pick, terms } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Math level 2: integration, Taylor series and limits, multivariable calculus, and constrained optimization. */

function power(base: Rational, exponent: number): Rational {
  return rational(base.num ** exponent, base.den ** exponent)
}

/** "x", "−x", or "3x". */
function ax(coefficient: number): string {
  return terms([[coefficient, 'x']])
}

/** A fraction in parentheses when it's negative or has a denominator, for multiplying: "(−3/4)". */
function factorText(value: Rational): string {
  return value.num < 0 || value.den !== 1 ? `(${fraction(value)})` : fraction(value)
}

// Integration

function polynomialIntegral(random: RandomInt): TestQuestion {
  const a = random(-3, 3)
  const b = random(-6, 6)
  const c = random(-5, 5)
  const low = random(-2, 1)
  const high = low + random(1, 3)
  const antiderivative = (x: number) => add(add(rational(a * x ** 3, 3), rational(b * x * x, 2)), rational(c * x))
  const answer = subtract(antiderivative(high), antiderivative(low))
  return numberQuestion(
    'Integration',
    `Evaluate ∫ from ${num(low)} to ${num(high)} of (${terms([[a, 'x^{2}'], [b, 'x'], [c, '']])}) dx.`,
    answer,
    `An antiderivative is F(x) = ${terms([[a, 'x^{3}/3'], [b, 'x^{2}/2'], [c, 'x']])}. ` +
      `F(${num(high)}) − F(${num(low)}) = ${fraction(antiderivative(high))} − ${factorText(antiderivative(low))} = ${fraction(answer)}.`,
  )
}

function substitution(random: RandomInt): TestQuestion {
  const top = random(1, 2)
  const n = random(1, 3)
  const end = top * top + 1
  const answer = rational(end ** (n + 1) - 1, n + 1)
  return numberQuestion(
    'Integration',
    `Evaluate ∫ from 0 to ${top} of 2x(x^{2} + 1)^{${n}} dx.`,
    answer,
    `Let u = x^{2} + 1, du = 2x dx, so u runs from 1 to ${end}: ∫ u^{${n}} du = [u^{${n + 1}}/${n + 1}] = ` +
      `(${end}^{${n + 1}} − 1)/${n + 1} = ${fraction(answer)}.`,
  )
}

function gammaIntegral(random: RandomInt): TestQuestion {
  const n = random(1, 5)
  const rate = random(1, 3)
  const answer = rational(factorial(n), rate ** (n + 1))
  const exponent = rate === 1 ? '−x' : `−${rate}x`
  return numberQuestion(
    'Integration',
    `Evaluate ∫ from 0 to ∞ of x^{${n}}e^{${exponent}} dx.`,
    answer,
    `Integrating by parts ${n} ${n === 1 ? 'time' : 'times'} gives n!/a^{n+1} = ${factorial(n)}/${rate}^{${n + 1}} = ${fraction(answer)}.`,
  )
}

function densityQuestion(random: RandomInt): TestQuestion {
  const k = random(1, 5)
  const kind = random(0, 2)
  if (kind === 0) {
    return numberQuestion(
      'Integration',
      `f(x) = c·x^{${k}} on [0, 1] (and 0 elsewhere) is a probability density. What is c?`,
      k + 1,
      `The density must integrate to 1: c · ∫₀¹ x^{${k}} dx = c/${k + 1} = 1, so c = ${k + 1}.`,
    )
  }
  if (kind === 1) {
    const answer = rational(k + 1, k + 2)
    return numberQuestion(
      'Integration',
      `X has density ${k + 1}x^{${k}} on [0, 1]. What is E[X]?`,
      answer,
      `E[X] = ∫₀¹ x · ${k + 1}x^{${k}} dx = ${k + 1}/${k + 2} = ${fraction(answer)}.`,
    )
  }
  const cut = pick([rational(1, 2), rational(1, 3), rational(2, 3)], random)
  const answer = power(cut, k + 1)
  return numberQuestion(
    'Integration',
    `X has density ${k + 1}x^{${k}} on [0, 1]. What is P(X ≤ ${fraction(cut)})?`,
    answer,
    `The CDF is F(t) = t^{${k + 1}}, so P = (${fraction(cut)})^{${k + 1}} = ${fraction(answer)}.`,
  )
}

function averageValue(random: RandomInt): TestQuestion {
  const a = nonzero(-3, 3, random)
  const width = random(1, 4)
  const low = random(0, 3)
  const high = low + width
  const integral = rational(a * (high ** 3 - low ** 3), 3)
  const answer = divide(integral, rational(width))
  return numberQuestion(
    'Integration',
    `What is the average value of f(x) = ${terms([[a, 'x^{2}']])} on [${low}, ${high}]?`,
    answer,
    `Average = (1/(b − a))∫f = (1/${width}) · ${paren(a)} · (${high}^{3} − ${low}^{3})/3 = ${fraction(answer)}.`,
  )
}

export const INTEGRATION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'What is ∫ from −∞ to ∞ of exp(−x^{2}) dx?',
    correct: '√π',
    wrong: ['1', 'π', '√(2π)'],
    explanation: 'The Gaussian integral: square it and switch to polar coordinates. √(2π) normalizes exp(−x^{2}/2).',
  },
  {
    prompt: 'For an odd function f, ∫ from −a to a of f(x) dx equals',
    correct: '0',
    wrong: ['2∫₀ᵃ f(x) dx', 'f(a) − f(−a)', 'It depends on f'],
    explanation: 'The areas on each side cancel, e.g. ∫ x^{3} dx over [−2, 2] = 0.',
  },
  {
    prompt: 'The fundamental theorem of calculus says ∫ₐᵇ f(x) dx equals',
    correct: 'F(b) − F(a), for any antiderivative F of f',
    wrong: ['f(b) − f(a)', 'f′(b) − f′(a)', '(b − a)f(a)'],
    explanation: 'Integration undoes differentiation; the constant of integration cancels.',
  },
  {
    prompt: 'What is ∫ (1/x) dx?',
    correct: 'ln|x| + C',
    wrong: ['x^{0}/0 + C', '−1/x^{2} + C', 'e^{x} + C'],
    explanation: 'The power rule fails at n = −1; the logarithm fills the gap.',
  },
  {
    prompt: 'Integration by parts is the integral form of',
    correct: 'The product rule',
    wrong: ['The chain rule', 'The quotient rule', 'L’Hôpital’s rule'],
    explanation: '∫u dv = uv − ∫v du comes from (uv)′ = u′v + uv′. Substitution is the chain rule’s version.',
  },
]

export const INTEGRATION_LESSON: Lesson = {
  keyIdea: [
    String.raw`An integral adds up a quantity over a range: the area under \(f\), a total from a rate, or, when \(f\) ` +
      String.raw`is a density, a probability. You never sum slivers by hand: find any antiderivative \(F\) (a function ` +
      String.raw`with \(F' = f\)) and take \(F(b) - F(a)\). That is the fundamental theorem of calculus.`,
    String.raw`Most integrals give way to one of two moves. Substitution undoes the chain rule: when an inside ` +
      String.raw`function and its derivative both appear, like \(2x\) next to \(x^2 + 1\), call the inside \(u\). ` +
      String.raw`Integration by parts undoes the product rule: let \(u\) be the factor that gets simpler when ` +
      String.raw`differentiated (a power of \(x\)) and \(dv\) one you can integrate (like \(e^x\)).`,
    String.raw`In probability, a density integrates to 1, a probability is the area over an interval, and an ` +
      String.raw`expectation is \(\int x f(x)\,dx\). Symmetry saves work too: an odd function integrates to 0 over ` +
      String.raw`\([-a, a]\).`,
  ],
  formulas: [
    String.raw`\int_a^b f(x)\,dx = F(b) - F(a), \quad F' = f`,
    String.raw`\int x^n\,dx = \frac{x^{n+1}}{n+1} + C \quad (n \neq -1)`,
    String.raw`\int f(g(x))\,g'(x)\,dx = \int f(u)\,du`,
    String.raw`\int u\,dv = uv - \int v\,du`,
  ],
  example: {
    problem: String.raw`Evaluate \(\int_0^1 x e^x\,dx\).`,
    steps: [
      String.raw`No substitution fits: there is no inside function with its derivative next to it. It is a product ` +
        String.raw`of \(x\) and \(e^x\), so try parts.`,
      String.raw`Let \(u = x\), which gets simpler when differentiated (\(du = dx\)), and \(dv = e^x\,dx\), which ` +
        String.raw`integrates to \(v = e^x\).`,
      String.raw`Parts: \(\int_0^1 x e^x\,dx = \big[x e^x\big]_0^1 - \int_0^1 e^x\,dx\).`,
      String.raw`The first piece is \(1 \cdot e - 0 = e\). The second is \(\big[e^x\big]_0^1 = e - 1\).`,
      String.raw`Subtract: \(e - (e - 1) = 1\).`,
    ],
    answer: '1',
  },
  trap:
    String.raw`Changing the variable but not the limits. After substituting \(u = x^2 + 1\) in an integral from ` +
    String.raw`\(x = 0\) to \(x = 2\), the new limits are \(u = 1\) to \(u = 5\). Either switch the limits to ` +
    String.raw`\(u\) values or switch back to \(x\) before plugging in, but never mix the two.`,
}

// Taylor series & limits

function expansionLimit(random: RandomInt): TestQuestion {
  const a = random(1, 9)
  const b = random(1, 9)
  const kind = random(0, 3)
  if (kind === 0) {
    const answer = rational(a, b)
    return numberQuestion(
      'Taylor series & limits',
      `Evaluate the limit as x → 0 of sin(${ax(a)})/(${ax(b)}).`,
      answer,
      `sin(${ax(a)}) ≈ ${ax(a)} near 0, so the ratio tends to ${a}/${b} = ${fraction(answer)}.`,
    )
  }
  if (kind === 1) {
    const answer = rational(a * a, 2)
    return numberQuestion(
      'Taylor series & limits',
      `Evaluate the limit as x → 0 of (1 − cos(${ax(a)}))/x^{2}.`,
      answer,
      `cos u ≈ 1 − u^{2}/2, so 1 − cos(${ax(a)}) ≈ ${terms([[a * a, 'x^{2}']])}/2 and the limit is ${fraction(answer)}.`,
    )
  }
  if (kind === 2) {
    const answer = rational(a, b)
    return numberQuestion(
      'Taylor series & limits',
      `Evaluate the limit as x → 0 of (e^{${ax(a)}} − 1)/(${ax(b)}).`,
      answer,
      `e^{u} ≈ 1 + u, so e^{${ax(a)}} − 1 ≈ ${ax(a)} and the limit is ${a}/${b} = ${fraction(answer)}.`,
    )
  }
  const answer = rational(a, b)
  return numberQuestion(
    'Taylor series & limits',
    `Evaluate the limit as x → 0 of ln(1 + ${ax(a)})/(${ax(b)}).`,
    answer,
    `ln(1 + u) ≈ u, so the limit is ${a}/${b} = ${fraction(answer)}.`,
  )
}

function taylorCoefficient(random: RandomInt): TestQuestion {
  const k = random(2, 4)
  const kind = random(0, 2)
  if (kind === 0) {
    const a = nonzero(-3, 3, random)
    const answer = rational(a ** k, factorial(k))
    return numberQuestion(
      'Taylor series & limits',
      `What is the coefficient of x^{${k}} in the Taylor series of e^{${ax(a)}} about 0?`,
      answer,
      `e^{u} = Σ u^{n}/n!, so the x^{${k}} term is ${paren(a)}^{${k}}/${k}! = ${num(a ** k)}/${factorial(k)} = ${fraction(answer)}.`,
    )
  }
  if (kind === 1) {
    const a = nonzero(-3, 3, random)
    const answer = rational(a ** k)
    return numberQuestion(
      'Taylor series & limits',
      `What is the coefficient of x^{${k}} in the Taylor series of 1/(1 − ${a < 0 ? `(${ax(a)})` : ax(a)}) about 0?`,
      answer,
      `1/(1 − u) = 1 + u + u^{2} + …, so the x^{${k}} term is ${paren(a)}^{${k}} = ${fraction(answer)}.`,
    )
  }
  const answer = rational(k % 2 === 0 ? -1 : 1, k)
  return numberQuestion(
    'Taylor series & limits',
    `What is the coefficient of x^{${k}} in the Taylor series of ln(1 + x) about 0?`,
    answer,
    `ln(1 + x) = x − x^{2}/2 + x^{3}/3 − …, so the x^{${k}} coefficient is ${fraction(answer)}.`,
  )
}

function linearEstimate(random: RandomInt): TestQuestion {
  const rate = pick([rational(1, 100), rational(2, 100), rational(3, 100), rational(1, 20), rational(1, 10)], random)
  const n = random(2, 12)
  const answer = add(ONE, multiply(rational(n), rate))
  return numberQuestion(
    'Taylor series & limits',
    `Estimate (1 + ${fraction(rate)})^{${n}} with the first-order (linear) approximation.`,
    answer,
    `(1 + x)^{n} ≈ 1 + nx for small x: 1 + ${n} · ${fraction(rate)} = ${fraction(answer)}. (The true value is a little higher.)`,
  )
}

function sqrtEstimate(random: RandomInt): TestQuestion {
  const h = pick([rational(1, 10), rational(1, 5), rational(-1, 10), rational(1, 4), rational(-1, 5)], random)
  const answer = subtract(add(ONE, divide(h, rational(2))), divide(multiply(h, h), rational(8)))
  return numberQuestion(
    'Taylor series & limits',
    `Estimate √(1 + ${factorText(h)}) with the second-order Taylor approximation √(1 + x) ≈ 1 + x/2 − x^{2}/8.`,
    answer,
    `1 + ${factorText(h)}/2 − ${factorText(h)}^{2}/8 = ${fraction(answer)}.`,
  )
}

function rationalLimit(random: RandomInt): TestQuestion {
  const a = nonzero(-9, 9, random)
  const b = random(1, 9)
  const answer = rational(a, b)
  const top = terms([
    [a, 'x^{2}'],
    [random(-9, 9), 'x'],
    [random(-9, 9), ''],
  ])
  const bottom = terms([
    [b, 'x^{2}'],
    [random(-9, 9), 'x'],
    [random(1, 9), ''],
  ])
  return numberQuestion(
    'Taylor series & limits',
    `Evaluate the limit as x → ∞ of (${top})/(${bottom}).`,
    answer,
    `Divide top and bottom by x^{2}; every other term vanishes, leaving ${num(a)}/${b} = ${fraction(answer)}.`,
  )
}

export const TAYLOR_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'The Taylor series of e^{x} about 0 is',
    correct: '1 + x + x^{2}/2! + x^{3}/3! + …',
    wrong: ['1 + x + x^{2} + x^{3} + …', 'x − x^{3}/3! + x^{5}/5! − …', '1 − x + x^{2} − x^{3} + …'],
    explanation: 'Every derivative of e^{x} is e^{x}, which is 1 at 0, so the coefficients are 1/n!.',
  },
  {
    prompt: 'The series 1 + x + x^{2} + … for 1/(1 − x) converges for',
    correct: '|x| < 1',
    wrong: ['All x', 'x < 1', '|x| ≤ 1'],
    explanation: 'It’s geometric; the radius of convergence is the distance to the singularity at x = 1.',
  },
  {
    prompt: 'The “rule of 72” for doubling time at r% a year comes from',
    correct: 'ln 2 ≈ 0.693 and ln(1 + r) ≈ r',
    wrong: ['72 being divisible by many numbers only', 'e ≈ 2.72', '2^{6} ≈ 72'],
    explanation: 'Doubling time = ln 2/ln(1 + r) ≈ 0.69/r; 72 is used because it divides nicely and corrects for typical rates.',
  },
  {
    prompt: 'What is the limit as n → ∞ of (1 + 1/n)^{n}?',
    correct: 'e',
    wrong: ['1', '∞', '2'],
    explanation: 'Continuous compounding: n ln(1 + 1/n) → 1, so the limit is e^{1}.',
  },
  {
    prompt: 'L’Hôpital’s rule applies to a limit of f/g when it has the form',
    correct: '0/0 or ∞/∞',
    wrong: ['Any form', '1/0', '0 · 1'],
    explanation: 'For indeterminate quotients, lim f/g = lim f′/g′ (when the right side exists).',
  },
]

export const TAYLOR_LESSON: Lesson = {
  keyIdea: [
    String.raw`Near a point, a smooth function looks like a polynomial. Its Taylor series about 0 matches the ` +
      String.raw`function’s value, slope, curvature, and so on: the coefficient of \(x^n\) is ` +
      String.raw`\(\dfrac{f^{(n)}(0)}{n!}\). Keeping the first one or two terms gives the quick estimates traders ` +
      'make in their heads.',
    String.raw`Learn four expansions by heart: \(e^x\), \(\ln(1 + x)\), \(\dfrac{1}{1 - x}\), and \((1 + x)^n\). ` +
      String.raw`The first term you drop tells you the error: for small \(x\), each term is roughly \(x\) times ` +
      'smaller than the one before.',
    String.raw`Expansions also settle limits of the form \(\tfrac{0}{0}\): replace each piece by its first nonzero ` +
      'term and the limit falls out. L’Hôpital’s rule (differentiate the top and bottom separately) does the same ' +
      'job when an expansion isn’t handy.',
  ],
  formulas: [
    String.raw`f(x) = f(0) + f'(0)\,x + \frac{f''(0)}{2!}\,x^2 + \cdots`,
    String.raw`e^x = 1 + x + \frac{x^2}{2} + \frac{x^3}{6} + \cdots`,
    String.raw`\ln(1 + x) = x - \frac{x^2}{2} + \frac{x^3}{3} - \cdots`,
    String.raw`(1 + x)^n \approx 1 + nx + \frac{n(n-1)}{2}\,x^2`,
  ],
  example: {
    problem:
      String.raw`A stock’s log return over a month is 0.05, so its simple return is \(e^{0.05} - 1\). Estimate it ` +
      'to two decimal places of a percent, and say how far off just calling it 5% is.',
    steps: [
      String.raw`Expand: \(e^{0.05} - 1 = 0.05 + \dfrac{0.05^2}{2} + \dfrac{0.05^3}{6} + \cdots\).`,
      String.raw`The second term is \(\dfrac{0.0025}{2} = 0.00125\), or 0.125%.`,
      String.raw`The third is \(\dfrac{0.000125}{6} \approx 0.00002\), about 0.002%: too small to change the ` +
        'second decimal, so stop there.',
      String.raw`So \(e^{0.05} - 1 \approx 0.05 + 0.00125 = 0.05125\), a simple return of about 5.13%.`,
      String.raw`Calling it 5% drops the \(\dfrac{x^2}{2}\) term, about an eighth of a percent. That gap grows with ` +
        'the square of the return: at a 20% log return it is already about 2%.',
    ],
    answer: 'About 5.13%, an eighth of a percent more than 5%',
  },
  trap:
    String.raw`Using a first-order estimate where the second-order term matters. \((1 + x)^n \approx 1 + nx\) is ` +
    String.raw`fine when \(nx\) is small, but for \(1.05^{20}\) it gives 2 while the truth is about 2.65. Here ` +
    String.raw`\(nx = 1\) isn’t small, so the dropped terms count.`,
}

// Multivariable calculus

function partialDerivative(random: RandomInt): TestQuestion {
  const a = nonzero(-4, 4, random)
  const b = nonzero(-4, 4, random)
  const c = random(-5, 5)
  const x = random(-3, 3)
  const y = random(-3, 3)
  const byX = random(0, 1) === 0
  const answer = byX ? 2 * a * x * y + b * y * y + c : a * x * x + 2 * b * x * y
  const f = terms([
    [a, 'x^{2}y'],
    [b, 'xy^{2}'],
    [c, 'x'],
  ])
  return numberQuestion(
    'Multivariable calculus',
    `f(x, y) = ${f}. What is ∂f/∂${byX ? 'x' : 'y'} at (${num(x)}, ${num(y)})?`,
    answer,
    byX
      ? `∂f/∂x = ${terms([[2 * a, 'xy'], [b, 'y^{2}'], [c, '']])}; at (${num(x)}, ${num(y)}) that’s ${num(answer)}.`
      : `∂f/∂y = ${terms([[a, 'x^{2}'], [2 * b, 'xy']])}; at (${num(x)}, ${num(y)}) that’s ${num(answer)}.`,
  )
}

/** Unit vectors with rational components. */
const DIRECTIONS: [Rational, Rational][] = [
  [rational(3, 5), rational(4, 5)],
  [rational(4, 5), rational(-3, 5)],
  [rational(-3, 5), rational(4, 5)],
  [rational(5, 13), rational(12, 13)],
  [ONE, rational(0)],
]

function directionalDerivative(random: RandomInt): TestQuestion {
  const a = nonzero(-3, 3, random)
  const b = nonzero(-3, 3, random)
  const x = random(-2, 3)
  const y = random(-2, 3)
  const [u, v] = pick(DIRECTIONS, random)
  const gradX = 2 * a * x
  const gradY = 2 * b * y
  const answer = add(multiply(rational(gradX), u), multiply(rational(gradY), v))
  return numberQuestion(
    'Multivariable calculus',
    `f(x, y) = ${terms([[a, 'x^{2}'], [b, 'y^{2}']])}. What is the directional derivative at (${num(x)}, ${num(y)}) in the direction (${fraction(u)}, ${fraction(v)})?`,
    answer,
    `∇f = (${terms([[2 * a, 'x']])}, ${terms([[2 * b, 'y']])}) = (${num(gradX)}, ${num(gradY)}) there. Dot it with the unit direction: ` +
      `${num(gradX)} · ${factorText(u)} + ${paren(gradY)} · ${factorText(v)} = ${fraction(answer)}.`,
  )
}

const CRITICAL_POINT_KINDS = ['Local minimum', 'Local maximum', 'Saddle point'] as const

function classifyCritical(random: RandomInt): TestQuestion {
  const a = nonzero(-4, 4, random)
  const c = nonzero(-4, 4, random)
  let b = random(-6, 6)
  // A zero determinant is a degenerate case the test can't classify; b + 1 can't also make it zero.
  if (4 * a * c === b * b) b++
  const determinant = 4 * a * c - b * b
  const kind = determinant < 0 ? 2 : a > 0 ? 0 : 1
  return {
    kind: 'choice',
    topic: 'Multivariable calculus',
    prompt: `What kind of critical point does f(x, y) = ${terms([[a, 'x^{2}'], [b, 'xy'], [c, 'y^{2}']])} have at the origin?`,
    choices: [...CRITICAL_POINT_KINDS],
    correctIndex: kind,
    explanation:
      `The Hessian is [[${num(2 * a)}, ${num(b)}], [${num(b)}, ${num(2 * c)}]] with determinant ${num(2 * a)} · ${paren(2 * c)} − ${paren(b)}^{2} = ${num(determinant)}. ` +
      (determinant < 0
        ? 'Negative means a saddle.'
        : `Positive with f_{xx} = ${num(2 * a)} ${a > 0 ? '> 0 means a minimum' : '< 0 means a maximum'}.`),
  }
}

function rectangleIntegral(random: RandomInt): TestQuestion {
  const m = random(0, 3)
  const n = random(0, 3)
  // Ends of 3 only with low powers, so answers stay small enough to work out by hand.
  const xEnd = random(1, m === 3 ? 2 : 3)
  const yEnd = random(1, n === 3 ? 2 : 3)
  const xPart = rational(xEnd ** (m + 1), m + 1)
  const yPart = rational(yEnd ** (n + 1), n + 1)
  const answer = multiply(xPart, yPart)
  const integrand = `${m === 0 ? '' : m === 1 ? 'x' : `x^{${m}}`}${n === 0 ? '' : n === 1 ? 'y' : `y^{${n}}`}` || '1'
  return numberQuestion(
    'Multivariable calculus',
    `Evaluate the double integral of ${integrand} over the rectangle 0 ≤ x ≤ ${xEnd}, 0 ≤ y ≤ ${yEnd}.`,
    answer,
    `It splits into ∫₀^{${xEnd}} x^{${m}} dx · ∫₀^{${yEnd}} y^{${n}} dy = ${fraction(xPart)} · ${fraction(yPart)} = ${fraction(answer)}.`,
  )
}

function twoUniforms(random: RandomInt): TestQuestion {
  const kind = random(0, 2)
  if (kind === 0) {
    const t = pick([rational(1, 2), rational(1, 3), rational(2, 3), rational(3, 4), ONE], random)
    const answer = divide(multiply(t, t), rational(2))
    return numberQuestion(
      'Multivariable calculus',
      `X and Y are independent and uniform on [0, 1]. What is P(X + Y < ${fraction(t)})?`,
      answer,
      `The region under the line x + y = ${fraction(t)} in the unit square is a triangle of area ${factorText(t)}^{2}/2 = ${fraction(answer)}.`,
    )
  }
  if (kind === 1) {
    const k = random(2, 6)
    const answer = rational(1, 2 * k)
    return numberQuestion(
      'Multivariable calculus',
      `X and Y are independent and uniform on [0, 1]. What is P(X > ${k}Y)?`,
      answer,
      `The region y < x/${k} is a triangle with legs 1 and 1/${k}: area 1/(2 · ${k}) = ${fraction(answer)}.`,
    )
  }
  const d = pick([rational(1, 2), rational(1, 3), rational(1, 4), rational(1, 5)], random)
  const answer = subtract(ONE, multiply(subtract(ONE, d), subtract(ONE, d)))
  return numberQuestion(
    'Multivariable calculus',
    `X and Y are independent and uniform on [0, 1]. What is P(|X − Y| < ${fraction(d)})?`,
    answer,
    `The complement is two corner triangles with legs 1 − ${fraction(d)}, together area (${fraction(subtract(ONE, d))})^{2}. ` +
      `So P = 1 − ${fraction(multiply(subtract(ONE, d), subtract(ONE, d)))} = ${fraction(answer)}.`,
  )
}

export const MULTIVARIABLE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'The gradient ∇f at a point points in the direction of',
    correct: 'Steepest increase of f',
    wrong: ['Steepest decrease of f', 'Zero change in f', 'The origin'],
    explanation: 'The directional derivative ∇f · u is largest when u lines up with ∇f; gradient descent steps the other way.',
  },
  {
    prompt: 'For a smooth f, the mixed partials ∂^{2}f/∂x∂y and ∂^{2}f/∂y∂x are',
    correct: 'Equal',
    wrong: ['Negatives of each other', 'Unrelated', 'Equal only at critical points'],
    explanation: 'Clairaut’s theorem, which is why the Hessian is symmetric.',
  },
  {
    prompt: 'Switching a double integral to polar coordinates replaces dx dy with',
    correct: 'r dr dθ',
    wrong: ['dr dθ', 'r^{2} dr dθ', 'dθ/r'],
    explanation: 'The Jacobian of (r, θ) → (r cos θ, r sin θ) is r: area elements grow with distance from the origin.',
  },
  {
    prompt: 'A function whose Hessian is positive semidefinite everywhere is',
    correct: 'Convex',
    wrong: ['Concave', 'Linear', 'Bounded'],
    explanation: 'Nonnegative curvature in every direction; any local minimum is then global.',
  },
]

export const MULTIVARIABLE_LESSON: Lesson = {
  keyIdea: [
    String.raw`With several inputs, a partial derivative changes one variable and holds the rest fixed. Stack them ` +
      String.raw`into the gradient \(\nabla f\): it points uphill, the way \(f\) rises fastest, and its length is ` +
      String.raw`that fastest rate. The rate in any unit direction \(u\) is \(\nabla f \cdot u\).`,
    String.raw`Critical points are where every partial is zero. The second partials form the Hessian, and its ` +
      String.raw`determinant \(D = f_{xx}f_{yy} - f_{xy}^2\) sorts them: \(D > 0\) with \(f_{xx} > 0\) is a ` +
      String.raw`minimum, \(D > 0\) with \(f_{xx} < 0\) a maximum, and \(D < 0\) a saddle, rising one way and ` +
      'falling another.',
    'A double integral adds up over a region. Over a rectangle with a product integrand it splits into two single ' +
      'integrals. Over the unit square it can be a probability for two independent uniform numbers, where the ' +
      'answer is just an area.',
  ],
  formulas: [
    String.raw`\nabla f = \left(\frac{\partial f}{\partial x},\ \frac{\partial f}{\partial y}\right)`,
    String.raw`D_u f = \nabla f \cdot u, \quad \lVert u \rVert = 1`,
    String.raw`H = \begin{pmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{pmatrix}, \quad D = f_{xx}f_{yy} - f_{xy}^2`,
    String.raw`\int_c^d \int_a^b g(x)\,h(y)\,dx\,dy = \int_a^b g(x)\,dx \cdot \int_c^d h(y)\,dy`,
  ],
  example: {
    problem: String.raw`Find and classify the critical points of \(f(x, y) = x^3 - 3x + y^2\).`,
    steps: [
      String.raw`Partials: \(f_x = 3x^2 - 3\) and \(f_y = 2y\).`,
      String.raw`Set both to zero: \(y = 0\), and \(x^2 = 1\), so \(x = 1\) or \(x = -1\). The critical points ` +
        String.raw`are \((1, 0)\) and \((-1, 0)\).`,
      String.raw`Second partials: \(f_{xx} = 6x\), \(f_{yy} = 2\), \(f_{xy} = 0\), so \(D = 6x \cdot 2 - 0^2 = 12x\).`,
      String.raw`At \((1, 0)\): \(D = 12 > 0\) and \(f_{xx} = 6 > 0\), a local minimum, with ` +
        String.raw`\(f = 1 - 3 + 0 = -2\).`,
      String.raw`At \((-1, 0)\): \(D = -12 < 0\), a saddle. Along \(x\) it peaks there, but along \(y\) it bottoms ` +
        'out.',
    ],
    answer: String.raw`A local minimum at \((1, 0)\) with \(f = -2\), and a saddle at \((-1, 0)\)`,
  },
  trap:
    String.raw`Calling a point a maximum because \(f_{xx} < 0\) without checking \(D\). At \((-1, 0)\) above, ` +
    String.raw`\(f_{xx} = -6\), yet it is a saddle because \(D < 0\). And when \(D = 0\) the test says nothing: ` +
    'look at the function itself.',
}

// Constrained optimization

function productUnderBudget(random: RandomInt): TestQuestion {
  const a = random(1, 5)
  const b = random(1, 5)
  const budget = random(2, 20)
  const answer = rational(budget * budget, 4 * a * b)
  return numberQuestion(
    'Constrained optimization',
    `Maximize xy subject to ${terms([[a, 'x'], [b, 'y']])} = ${budget} (x, y ≥ 0). What is the maximum?`,
    answer,
    `Lagrange (or AM–GM): spend half the budget on each, so ${ax(a)} = ${terms([[b, 'y']])} = ${budget}/2. Then xy = (${budget}/2)^{2}/(${a} · ${b}) = ${fraction(answer)}.`,
  )
}

function closestPoint(random: RandomInt): TestQuestion {
  const a = nonzero(-4, 4, random)
  const b = nonzero(-4, 4, random)
  const c = nonzero(-12, 12, random)
  const answer = rational(c * c, a * a + b * b)
  return numberQuestion(
    'Constrained optimization',
    `Minimize x^{2} + y^{2} subject to ${terms([[a, 'x'], [b, 'y']])} = ${num(c)}. What is the minimum?`,
    answer,
    `∇(x^{2} + y^{2}) = λ(${num(a)}, ${num(b)}) puts the point along (${num(a)}, ${num(b)}); it’s the squared distance from the origin to the line: ` +
      `c^{2}/(a^{2} + b^{2}) = ${c * c}/${a * a + b * b} = ${fraction(answer)}.`,
  )
}

function multiplierValue(random: RandomInt): TestQuestion {
  const total = random(2, 30)
  const answer = rational(total, 2)
  return numberQuestion(
    'Constrained optimization',
    `Maximize xy subject to x + y = ${total}. What is the Lagrange multiplier λ at the optimum (with ∇(xy) = λ∇(x + y))?`,
    answer,
    `(y, x) = λ(1, 1), so x = y = λ, and x + y = ${total} gives λ = ${fraction(answer)}. It’s also d(max)/d(${total}): ` +
      `the max ${total}^{2}/4 grows by ${total}/2 per unit of budget.`,
  )
}

function minimumVariance(random: RandomInt): TestQuestion {
  const sigma1 = random(1, 6) * 5
  const sigma2 = random(1, 6) * 5
  const rho = pick([rational(0), rational(1, 2), rational(-1, 2), rational(1, 5)], random)
  const covariance = multiply(rho, rational(sigma1 * sigma2))
  const denominator = subtract(rational(sigma1 * sigma1 + sigma2 * sigma2), multiply(rational(2), covariance))
  const answer = divide(subtract(rational(sigma2 * sigma2), covariance), denominator)
  return numberQuestion(
    'Constrained optimization',
    `Two assets have volatilities ${sigma1}% and ${sigma2}% and correlation ${fraction(rho)}. With weights adding to 1, what weight on the first asset minimizes portfolio variance?`,
    answer,
    `w = (σ₂^{2} − Cov)/(σ₁^{2} + σ₂^{2} − 2Cov), with Cov = ${fraction(covariance)}: ` +
      `${fraction(subtract(rational(sigma2 * sigma2), covariance))}/${fraction(denominator)} = ${fraction(answer)}.`,
  )
}

function quadraticOptimum(random: RandomInt): TestQuestion {
  const a = nonzero(-5, 5, random)
  const b = random(-12, 12)
  const c = random(-10, 10)
  const where = rational(-b, 2 * a)
  const value = subtract(rational(c), rational(b * b, 4 * a))
  const kind = a > 0 ? 'minimum' : 'maximum'
  return numberQuestion(
    'Constrained optimization',
    `What is the ${kind} value of f(x) = ${terms([[a, 'x^{2}'], [b, 'x'], [c, '']])}?`,
    value,
    `f′(x) = ${terms([[2 * a, 'x'], [b, '']])} = 0 at x = ${fraction(where)}, and f there is c − b^{2}/(4a) = ${fraction(value)}.`,
  )
}

function meanVarianceWeight(random: RandomInt): TestQuestion {
  const excess = pick([rational(1, 20), rational(1, 10), rational(3, 50), rational(2, 25)], random)
  const variance = pick([rational(1, 25), rational(1, 16), rational(1, 10), rational(1, 20)], random)
  const aversion = random(1, 5)
  const answer = divide(excess, multiply(rational(aversion), variance))
  return numberQuestion(
    'Constrained optimization',
    `An investor maximizes μw − (γ/2)σ^{2}w^{2} with excess return μ = ${fraction(excess)}, variance σ^{2} = ${fraction(variance)}, and risk aversion γ = ${aversion}. What is the optimal weight w?`,
    answer,
    `Set the derivative μ − γσ^{2}w to 0: w = μ/(γσ^{2}) = ${fraction(excess)}/(${aversion} · ${fraction(variance)}) = ${fraction(answer)}.`,
  )
}

export const OPTIMIZATION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'At a constrained optimum found with Lagrange multipliers,',
    correct: '∇f is parallel to ∇g (∇f = λ∇g)',
    wrong: ['∇f = 0', '∇g = 0', '∇f is perpendicular to ∇g'],
    explanation: 'Otherwise you could slide along the constraint and still improve f.',
  },
  {
    prompt: 'The Lagrange multiplier λ measures',
    correct: 'How much the optimum improves per unit of loosened constraint',
    wrong: ['The slope of the constraint', 'The optimal value itself', 'The curvature of f'],
    explanation: 'It’s the shadow price: a budget constraint’s λ is the marginal value of one more dollar.',
  },
  {
    prompt: 'For a convex objective over a convex set, a local minimum is',
    correct: 'A global minimum',
    wrong: ['Never global', 'Global only in one dimension', 'A saddle point'],
    explanation: 'That’s why convex problems, like mean–variance portfolios, can be solved reliably.',
  },
  {
    prompt: 'Complementary slackness (KKT) says that for an inequality constraint at the optimum',
    correct: 'Either the constraint is tight or its multiplier is 0',
    wrong: ['Every constraint is tight', 'Every multiplier is positive', 'The objective is linear'],
    explanation: 'A loose constraint has no shadow price; only binding ones push on the solution.',
  },
]

/** The four Math level 2 skills' question pools. */
export const OPTIMIZATION_LESSON: Lesson = {
  keyIdea: [
    String.raw`To maximize \(f\) while keeping \(g = c\), setting \(\nabla f = 0\) won’t do: the best point usually ` +
      'isn’t flat, it’s where moving along the constraint stops helping. That happens where the gradients are ' +
      String.raw`parallel, \(\nabla f = \lambda \nabla g\). Solve that together with \(g = c\).`,
    String.raw`The multiplier \(\lambda\) is a price: how much the best value rises per unit of extra budget, ` +
      String.raw`\(\lambda = \dfrac{df^*}{dc}\). In a portfolio problem it is the value of one more dollar of ` +
      'capital, or one more unit of allowed risk.',
    'Convexity tells you when you are done. A convex objective minimized over a convex set has no false bottoms: ' +
      'any local minimum is the global one. That is why mean–variance portfolio problems, with their quadratic ' +
      'risk term, have a single clean answer.',
  ],
  formulas: [
    String.raw`\nabla f = \lambda\,\nabla g, \quad g(x, y) = c`,
    String.raw`\mathcal{L}(x, y, \lambda) = f(x, y) - \lambda\,\big(g(x, y) - c\big)`,
    String.raw`\lambda = \frac{df^*}{dc}`,
  ],
  example: {
    problem:
      String.raw`Maximize \(f = x^2 y\) subject to \(x + y = 3\), with \(x, y \ge 0\). What is the maximum, and ` +
      'about how much would it grow if the budget rose from 3 to 3.1?',
    steps: [
      String.raw`Gradients: \(\nabla f = (2xy,\ x^2)\) and \(\nabla g = (1, 1)\) for \(g = x + y\).`,
      String.raw`Parallel means \(2xy = \lambda\) and \(x^2 = \lambda\), so \(2xy = x^2\). With \(x > 0\) ` +
        String.raw`(otherwise \(f = 0\)), that gives \(x = 2y\).`,
      String.raw`Use the constraint: \(2y + y = 3\), so \(y = 1\) and \(x = 2\). The maximum is ` +
        String.raw`\(f = 2^2 \cdot 1 = 4\).`,
      String.raw`The multiplier is \(\lambda = x^2 = 4\): each extra unit of budget adds about 4 to the maximum, ` +
        String.raw`so 0.1 more adds about \(4 \cdot 0.1 = 0.4\).`,
      String.raw`Check: the optimum always has \(x = 2y\), so with budget \(c\) the maximum is ` +
        String.raw`\(\dfrac{4c^3}{27}\). At \(c = 3.1\) that is about 4.41, up 0.41.`,
    ],
    answer: String.raw`4, at \(x = 2,\ y = 1\); a budget of 3.1 raises it by about 0.4`,
  },
  trap:
    'Forgetting to check the edges. Lagrange finds points where the gradients line up, but a maximum can sit on a ' +
    String.raw`boundary such as \(x = 0\), where that condition need not hold. Compare the Lagrange candidates with ` +
    'the edge values before answering.',
}

export const INTEGRATION_POOL: QuestionPool = {
  generated: [polynomialIntegral, substitution, gammaIntegral, densityQuestion, averageValue],
  written: INTEGRATION_CONCEPTS,
}

export const TAYLOR_POOL: QuestionPool = {
  generated: [expansionLimit, taylorCoefficient, linearEstimate, sqrtEstimate, rationalLimit],
  written: TAYLOR_CONCEPTS,
}

export const MULTIVARIABLE_POOL: QuestionPool = {
  generated: [partialDerivative, directionalDerivative, classifyCritical, rectangleIntegral, twoUniforms],
  written: MULTIVARIABLE_CONCEPTS,
}

export const OPTIMIZATION_POOL: QuestionPool = {
  generated: [productUnderBudget, closestPoint, multiplierValue, minimumVariance, quadraticOptimum, meanVarianceWeight],
  written: OPTIMIZATION_CONCEPTS,
}
