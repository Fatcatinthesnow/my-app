import { describe, expect, it } from 'vitest'
import { add, decimal, multiply, parseAnswer, rational, toDecimalString, toFractionString } from './rational'

describe('rational', () => {
  it('keeps decimals exact where plain numbers drift', () => {
    expect(0.1 * 3).not.toBe(0.3)
    expect(multiply(decimal(1, 1), rational(3))).toEqual(decimal(3, 1))
    expect(add(rational(1, 3), rational(1, 6))).toEqual(rational(1, 2))
  })

  it('writes values as decimals and fractions', () => {
    expect(toDecimalString(rational(7, 8))).toBe('0.875')
    expect(toDecimalString(rational(1, 16))).toBe('0.0625')
    expect(toDecimalString(rational(-25, 2))).toBe('-12.5')
    expect(toDecimalString(rational(48))).toBe('48')
    expect(toFractionString(rational(6, 16))).toBe('3/8')
    expect(toFractionString(rational(19, 12))).toBe('19/12')
    expect(() => toDecimalString(rational(1, 3))).toThrow()
  })
})

describe('parseAnswer', () => {
  it('reads whole numbers, decimals, and fractions', () => {
    expect(parseAnswer('48')).toEqual(rational(48))
    expect(parseAnswer('0.875')).toEqual(rational(7, 8))
    expect(parseAnswer('.5')).toEqual(rational(1, 2))
    expect(parseAnswer('-20')).toEqual(rational(-20))
    expect(parseAnswer('+15%')).toEqual(rational(15))
    expect(parseAnswer('3/8')).toEqual(rational(3, 8))
    expect(parseAnswer('2/4')).toEqual(rational(1, 2))
  })

  it('treats half-typed input as no answer yet', () => {
    for (const text of ['', '-', '.', '3/', '3.', '/8', '1/0', 'abc']) {
      expect(parseAnswer(text)).toBeNull()
    }
  })

  it('won’t take a fraction for a decimal question, or a decimal for a fraction one', () => {
    expect(parseAnswer('7/8', 'decimal')).toBeNull()
    expect(parseAnswer('0.375', 'fraction')).toBeNull()
    expect(parseAnswer('3/8', 'fraction')).toEqual(rational(3, 8))
    expect(parseAnswer('2', 'fraction')).toEqual(rational(2))
  })
})
