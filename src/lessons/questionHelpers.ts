import type { RandomInt } from '../mentalMath/questions'
import { add, rational, toFractionString, type Rational } from '../mentalMath/rational'
import type { TestQuestion } from './tests'

/** Shared building blocks for the skills' question generators. */

export const MINUS = '−'

/** A number with a real minus sign: "−3". */
export function num(value: number): string {
  return value < 0 ? `${MINUS}${-value}` : String(value)
}

/** A number in parentheses when negative, for writing it after × or ^: "(−3)". */
export function paren(value: number): string {
  return value < 0 ? `(${num(value)})` : String(value)
}

export function fraction(value: Rational): string {
  return toFractionString(value).replace('-', MINUS)
}

export function nonzero(min: number, max: number, random: RandomInt): number {
  const value = random(min, max - 1)
  return value >= 0 ? value + 1 : value
}

export function pick<T>(items: readonly T[], random: RandomInt): T {
  return items[random(0, items.length - 1)]
}

export function numberQuestion(topic: string, prompt: string, answer: number | Rational, explanation: string): TestQuestion {
  return { kind: 'number', topic, prompt, answer: typeof answer === 'number' ? rational(answer) : answer, explanation }
}

/** "x^{3}", "x", or "" for a constant term. */
export function xPower(power: number): string {
  return power === 0 ? '' : power === 1 ? 'x' : `x^{${power}}`
}

/**
 * Writes a sum like "3x^{2} − x + 4" from [coefficient, variable] pairs, leaving out zero
 * terms and writing a coefficient of 1 as just the variable.
 */
export function terms(parts: [number, string][]): string {
  const written = parts
    .filter(([coefficient]) => coefficient !== 0)
    .map(([coefficient, variable], index) => {
      const size = Math.abs(coefficient)
      const body = variable === '' ? String(size) : `${size === 1 ? '' : size}${variable}`
      if (index === 0) return coefficient < 0 ? `${MINUS}${body}` : body
      return `${coefficient < 0 ? MINUS : '+'} ${body}`
    })
  return written.length > 0 ? written.join(' ') : '0'
}

/** A coefficient in front of a function: "", "−", or "3". */
export function coefficientOf(value: number): string {
  return value === 1 ? '' : value === -1 ? MINUS : num(value)
}

export const ONE = rational(1)

/** a ÷ b for fractions. */
export function divide(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den, a.den * b.num)
}

export function sum(values: Rational[]): Rational {
  return values.reduce(add, rational(0))
}

/** 1 + 1/2 + … + 1/n. */
export function harmonic(n: number): Rational {
  return sum(Array.from({ length: n }, (_, index) => rational(1, index + 1)))
}

/** "−3 − 1 + 1 + 3", with real minus signs. */
export function sumText(values: number[]): string {
  return values
    .map((value, index) => (index === 0 ? num(value) : value < 0 ? `${MINUS} ${-value}` : `+ ${value}`))
    .join(' ')
}

export function factorial(n: number): number {
  let product = 1
  for (let factor = 2; factor <= n; factor++) product *= factor
  return product
}

/** n choose k. */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let result = 1
  for (let index = 1; index <= k; index++) result = (result * (n - k + index)) / index
  return Math.round(result)
}

/** n · (n − 1) · … for k factors: the ordered ways to pick k of n. */
export function permutations(n: number, k: number): number {
  let product = 1
  for (let index = 0; index < k; index++) product *= n - index
  return product
}
