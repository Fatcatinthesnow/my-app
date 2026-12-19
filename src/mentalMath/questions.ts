import {
  add,
  decimal,
  equals,
  multiply,
  rational,
  subtract,
  toDecimalString,
  toFractionString,
  type AnswerFormat,
  type Rational,
} from './rational'

export type GameMode = 'zetamac' | 'fractions' | 'percentages' | 'decimals' | 'big' | 'combined'

export type QuestionKind =
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'fraction-to-decimal'
  | 'fraction-to-percent'
  | 'fraction-of'
  | 'fraction-arithmetic'
  /** No longer asked; kept so games saved before it was dropped still show their breakdown. */
  | 'decimal-to-fraction'
  | 'percent-of'
  | 'percent-change'
  | 'percent-ratio'
  | 'percent-reverse'
  | 'decimal-addition'
  | 'decimal-multiplication'
  | 'decimal-division'
  | 'missing-number'
  | 'big-multiplication'
  | 'big-division'
  | 'square'

export const QUESTION_KIND_LABELS: Record<QuestionKind, string> = {
  addition: 'Addition',
  subtraction: 'Subtraction',
  multiplication: 'Multiplication',
  division: 'Division',
  'fraction-to-decimal': 'Fraction → decimal',
  'fraction-to-percent': 'Fraction → percent',
  'fraction-of': 'Fraction of a number',
  'fraction-arithmetic': 'Fraction arithmetic',
  'decimal-to-fraction': 'Decimal → fraction',
  'percent-of': 'Percent of',
  'percent-change': 'Percent change',
  'percent-ratio': 'What percent',
  'percent-reverse': 'Reverse percent',
  'decimal-addition': 'Decimal + and −',
  'decimal-multiplication': 'Decimal ×',
  'decimal-division': 'Decimal ÷',
  'missing-number': 'Missing number',
  'big-multiplication': 'Big ×',
  'big-division': 'Long division',
  square: 'Squares',
}

export interface Question {
  kind: QuestionKind
  prompt: string
  answer: Rational
  /** How the answer is shown in the breakdown. */
  answerText: string
  /** What the answer box accepts (see parseAnswer). */
  format: AnswerFormat
}

/** A random whole number from min to max, inclusive. */
export type RandomInt = (min: number, max: number) => number

export const randomInt: RandomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1))

function pick<T>(items: readonly T[], random: RandomInt): T {
  return items[random(0, items.length - 1)]
}

function question(kind: QuestionKind, prompt: string, answer: Rational, format: AnswerFormat = 'decimal'): Question {
  const answerText = format === 'decimal' ? toDecimalString(answer) : toFractionString(answer)
  return { kind, prompt, answer, answerText, format }
}

/** Retries `make` until it returns something; for questions that need "nice" numbers. */
function retry<T>(make: () => T | null): T {
  for (;;) {
    const made = make()
    if (made !== null) return made
  }
}

function differentFrom(value: Rational, make: () => Rational): Rational {
  return retry(() => {
    const other = make()
    return equals(other, value) ? null : other
  })
}

const dec = toDecimalString

/** Zetamac's default game: sums of 2–100, and times tables of 2–12 by 2–100. */
function zetamacQuestion(random: RandomInt): Question {
  const kind = pick(['addition', 'subtraction', 'multiplication', 'division'] as const, random)
  if (kind === 'addition' || kind === 'subtraction') {
    const a = random(2, 100)
    const b = random(2, 100)
    return kind === 'addition'
      ? question(kind, `${a} + ${b}`, rational(a + b))
      : question(kind, `${a + b} − ${a}`, rational(b))
  }
  const a = random(2, 12)
  const b = random(2, 100)
  return kind === 'multiplication'
    ? question(kind, `${a} × ${b}`, rational(a * b))
    : question(kind, `${a * b} ÷ ${a}`, rational(b))
}

/** Denominators whose fractions end as decimals: the eighths and sixteenths traders know cold. */
const TERMINATING_DENOMINATORS = [2, 4, 5, 8, 10, 16, 20, 25] as const
/** Denominators that repeat forever (thirds, sixths, sevenths, ninths, elevenths, twelfths). */
const REPEATING_DENOMINATORS = [3, 6, 7, 9, 11, 12] as const

function properFraction(denominators: readonly number[], random: RandomInt): Rational {
  const den = pick(denominators, random)
  return retry(() => {
    const value = rational(random(1, den - 1), den)
    return value.den === den ? value : null
  })
}

function roundTo(value: Rational, places: number): Rational {
  return decimal(Math.round((value.num / value.den) * 10 ** places), places)
}

function fractionsQuestion(random: RandomInt): Question {
  const kind = pick(['fraction-to-decimal', 'fraction-to-percent', 'fraction-of', 'fraction-arithmetic'] as const, random)
  const repeating = random(0, 2) === 0

  if (kind === 'fraction-to-decimal') {
    if (repeating) {
      const value = properFraction(REPEATING_DENOMINATORS, random)
      return question(kind, `${toFractionString(value)} ≈ ? (3 dp)`, roundTo(value, 3))
    }
    const value = properFraction(TERMINATING_DENOMINATORS, random)
    return question(kind, `${toFractionString(value)} as a decimal`, value)
  }

  if (kind === 'fraction-to-percent') {
    if (repeating) {
      const value = properFraction(REPEATING_DENOMINATORS, random)
      return question(kind, `${toFractionString(value)} ≈ ?% (1 dp)`, roundTo(multiply(value, rational(100)), 1))
    }
    const value = properFraction(TERMINATING_DENOMINATORS, random)
    return question(kind, `${toFractionString(value)} as a %`, multiply(value, rational(100)))
  }

  if (kind === 'fraction-of') {
    const value = properFraction([3, 4, 5, 6, 7, 8, 9, 12, 16], random)
    const whole = value.den * random(2, 25)
    return question(kind, `${toFractionString(value)} of ${whole}`, multiply(value, rational(whole)))
  }

  const denominators = [2, 3, 4, 5, 6, 8, 10, 12]
  const a = properFraction(denominators, random)
  const b = differentFrom(a, () => properFraction(denominators, random))
  const operation = pick(['+', '−', '×'] as const, random)
  // Answered as a fraction, or as a decimal when it has an exact one.
  if (operation === '+') return question(kind, `${toFractionString(a)} + ${toFractionString(b)}`, add(a, b), 'any')
  if (operation === '×') return question(kind, `${toFractionString(a)} × ${toFractionString(b)}`, multiply(a, b), 'any')
  const [larger, smaller] = a.num * b.den >= b.num * a.den ? [a, b] : [b, a]
  return question(kind, `${toFractionString(larger)} − ${toFractionString(smaller)}`, subtract(larger, smaller), 'any')
}

const PERCENTS = [1, 2, 4, 5, 10, 12.5, 15, 20, 25, 30, 35, 40, 45, 50, 60, 62.5, 70, 75, 80, 90, 110, 120, 125, 150, 200]

function percentOf(percent: number, base: number): Rational {
  return multiply(rational(percent * 10, 1000), rational(base))
}

function percentagesQuestion(random: RandomInt): Question {
  const kind = pick(['percent-of', 'percent-change', 'percent-ratio', 'percent-reverse'] as const, random)

  if (kind === 'percent-of') {
    // Half are swap-trick questions: 16% of 25 is 25% of 16.
    if (random(0, 1) === 0) {
      const percent = random(2, 99)
      const base = pick([20, 25, 50, 75, 125, 200, 250], random)
      return question(kind, `${percent}% of ${base}`, percentOf(percent, base))
    }
    // Otherwise any base, retried until the answer has at most 2 decimal places, like a price.
    return retry(() => {
      const percent = pick(PERCENTS, random)
      const base = random(4, 100) * pick([1, 5, 10], random)
      const answer = percentOf(percent, base)
      return 100 % answer.den === 0 ? question(kind, `${percent}% of ${base}`, answer) : null
    })
  }

  if (kind === 'percent-change') {
    // Pick the percent first (−50% to +100%), then a start price it divides evenly, so every
    // percent is equally likely rather than mostly the easy ones like +100%.
    const percent = retry(() => {
      const value = random(-10, 20) * 5
      return value === 0 ? null : value
    })
    const step = rational(percent, 100).den
    const before = step * random(Math.ceil(10 / step), Math.floor(500 / step))
    return question(kind, `${before} → ${(before * (100 + percent)) / 100}: % change`, rational(percent))
  }

  return retry(() => {
    const whole = random(2, 100) * pick([1, 2, 5, 10], random)
    const percent = pick(PERCENTS, random)
    const part = (whole * percent) / 100
    if (!Number.isInteger(part)) return null
    return kind === 'percent-ratio'
      ? question(kind, `${part} is what % of ${whole}`, rational(percent * 10, 10))
      : question(kind, `${part} is ${percent}% of ?`, rational(whole))
  })
}

/** A number with one decimal place that isn't whole, e.g. 3.6 or 14.4. */
function tenths(min: number, max: number, random: RandomInt): Rational {
  return retry(() => {
    const digits = random(min * 10, max * 10)
    return digits % 10 === 0 ? null : decimal(digits, 1)
  })
}

function decimalsQuestion(random: RandomInt): Question {
  const kind = pick(['decimal-addition', 'decimal-multiplication', 'decimal-division', 'missing-number'] as const, random)

  if (kind === 'decimal-addition') {
    const a = decimal(random(100, 9999), 2)
    const b = differentFrom(a, () => (random(0, 1) === 0 ? decimal(random(10, 999), 1) : decimal(random(100, 9999), 2)))
    if (random(0, 1) === 0) return question(kind, `${dec(a)} + ${dec(b)}`, add(a, b))
    const [larger, smaller] = a.num * b.den >= b.num * a.den ? [a, b] : [b, a]
    return question(kind, `${dec(larger)} − ${dec(smaller)}`, subtract(larger, smaller))
  }

  // Factors like Optiver's: 8.5 × 14.4, 0.25 × 48, or 6.5 × 7.
  const style = random(0, 2)
  const a = style === 1 ? decimal(pick([5, 25, 75, 125, 15, 35], random), 2) : tenths(0.2, 20, random)
  const b = style === 0 ? tenths(0.2, 20, random) : rational(random(2, 99))
  const product = multiply(a, b)

  if (kind === 'decimal-multiplication') return question(kind, `${dec(a)} × ${dec(b)}`, product)
  if (kind === 'decimal-division') return question(kind, `${dec(product)} ÷ ${dec(a)}`, b)
  // Missing number: the blank is either factor, or the dividend of a division.
  const blank = random(0, 2)
  if (blank === 0) return question(kind, `${dec(b)} × ? = ${dec(product)}`, a)
  if (blank === 1) return question(kind, `? × ${dec(a)} = ${dec(product)}`, b)
  return question(kind, `? ÷ ${dec(a)} = ${dec(b)}`, product)
}

function bigQuestion(random: RandomInt): Question {
  const kind = pick(['big-multiplication', 'big-multiplication', 'big-division', 'square'] as const, random)

  if (kind === 'square') {
    // Mostly 11–30, sometimes one ending in 5 (65² = 4225).
    const n = random(0, 3) === 0 ? random(3, 9) * 10 + 5 : random(11, 30)
    return question(kind, `${n}²`, rational(n * n))
  }

  if (kind === 'big-division') {
    const divisor = random(11, 99)
    const quotient = random(11, 99)
    return question(kind, `${divisor * quotient} ÷ ${divisor}`, rational(quotient))
  }

  const [a, b] = random(0, 2) === 0 ? [random(101, 999), random(2, 9)] : [random(11, 99), random(11, 99)]
  return question(kind, `${a} × ${b}`, rational(a * b))
}

const GENERATORS: Record<Exclude<GameMode, 'combined'>, (random: RandomInt) => Question> = {
  zetamac: zetamacQuestion,
  fractions: fractionsQuestion,
  percentages: percentagesQuestion,
  decimals: decimalsQuestion,
  big: bigQuestion,
}

/** A new question for the mode; Combined picks one of the other modes at random each time. */
export function nextQuestion(mode: GameMode, previous: Question | null, random: RandomInt = randomInt): Question {
  return retry(() => {
    const generatorMode = mode === 'combined' ? pick(Object.keys(GENERATORS) as (keyof typeof GENERATORS)[], random) : mode
    const generated = GENERATORS[generatorMode](random)
    return generated.prompt !== previous?.prompt ? generated : null
  })
}
