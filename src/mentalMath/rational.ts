/**
 * Exact numbers as a fraction of two integers, so answers like 0.1 × 3 compare equal to 0.3
 * (plain JavaScript numbers would give 0.30000000000000004). Always in lowest terms with a
 * positive denominator, so two equal values have equal fields.
 */
export interface Rational {
  num: number
  den: number
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b)
}

export function rational(num: number, den = 1): Rational {
  if (den === 0) throw new Error('A fraction can’t have a zero denominator.')
  const divisor = gcd(num, den) * Math.sign(den)
  return { num: num / divisor + 0, den: den / divisor }
}

export function add(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den + b.num * a.den, a.den * b.den)
}

export function subtract(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den - b.num * a.den, a.den * b.den)
}

export function multiply(a: Rational, b: Rational): Rational {
  return rational(a.num * b.num, a.den * b.den)
}

export function equals(a: Rational, b: Rational): boolean {
  return a.num === b.num && a.den === b.den
}

/** A decimal written in tenths, hundredths, …: decimal(375, 3) is 0.375. */
export function decimal(digits: number, places: number): Rational {
  return rational(digits, 10 ** places)
}

/** True when the value can be written exactly as a decimal (its denominator is 2s and 5s). */
export function isTerminating(value: Rational): boolean {
  let den = value.den
  while (den % 2 === 0) den /= 2
  while (den % 5 === 0) den /= 5
  return den === 1
}

/** Writes a terminating value as a decimal ("0.875", "-12.5", "48"). */
export function toDecimalString(value: Rational): string {
  if (!isTerminating(value)) throw new Error(`${value.num}/${value.den} has no exact decimal.`)
  let places = 0
  while (10 ** places % value.den !== 0) places++
  const scaled = Math.abs(value.num) * (10 ** places / value.den)
  const whole = Math.floor(scaled / 10 ** places)
  const fraction = places > 0 ? '.' + String(scaled % 10 ** places).padStart(places, '0') : ''
  return `${value.num < 0 ? '-' : ''}${whole}${fraction}`
}

/** Writes a value as a fraction in lowest terms ("3/8"), or a whole number ("2"). */
export function toFractionString(value: Rational): string {
  return value.den === 1 ? String(value.num) : `${value.num}/${value.den}`
}

export type AnswerFormat = 'decimal' | 'fraction' | 'any'

/**
 * Reads a typed answer: a whole number or decimal, and a fraction ("3/8") where the format
 * allows one. A "decimal" question takes no fractions, so "7/8 = ?" can't be answered by
 * copying the question; a "fraction" one needs a slash (or a whole number). A trailing % and a
 * leading + are ignored. Returns null for anything else, including half-typed input like "3/".
 */
export function parseAnswer(text: string, format: AnswerFormat = 'any'): Rational | null {
  const cleaned = text.trim().replace(/%$/, '').trim()
  const fraction = /^([-+]?\d+)\/(\d+)$/.exec(cleaned)
  if (fraction) {
    const den = Number(fraction[2])
    return format !== 'decimal' && den !== 0 ? rational(Number(fraction[1]), den) : null
  }
  const number = /^([-+]?)(\d*)(?:\.(\d+))?$/.exec(cleaned)
  if (!number || (number[2] === '' && number[3] === undefined)) return null
  const [, sign, whole, decimals = ''] = number
  const value = decimal(Number(`${sign === '-' ? '-' : ''}${whole || '0'}${decimals}`), decimals.length)
  return format === 'fraction' && value.den !== 1 ? null : value
}
