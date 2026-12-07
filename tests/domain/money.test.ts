import { describe, expect, it } from 'vitest'
import { formatWon, isValidAmount, MAX_AMOUNT, popDigit, pushDigits } from '../../src/domain/money'

describe('money', () => {
  it('formats won with optional sign', () => {
    expect(formatWon(1234567)).toBe('1,234,567원')
    expect(formatWon(-5000)).toBe('−5,000원')
    expect(formatWon(300, { sign: true })).toBe('+300원')
    expect(formatWon(0)).toBe('0원')
  })
  it('keypad respects the 9,999,999 limit (V2)', () => {
    expect(MAX_AMOUNT).toBe(9_999_999)
    expect(pushDigits(0, '0')).toBe(0)
    expect(pushDigits(0, '00')).toBe(0)
    expect(pushDigits(12, '00')).toBe(1200)
    expect(pushDigits(999_999, '9')).toBe(9_999_999)
    expect(pushDigits(9_999_999, '9')).toBe(9_999_999)
    expect(pushDigits(1_000_000, '00')).toBe(1_000_000)
    expect(popDigit(1234)).toBe(123)
    expect(popDigit(5)).toBe(0)
  })
  it('validates amounts', () => {
    expect(isValidAmount(1)).toBe(true)
    expect(isValidAmount(MAX_AMOUNT)).toBe(true)
    expect(isValidAmount(MAX_AMOUNT + 1)).toBe(false)
    expect(isValidAmount(0)).toBe(false)
    expect(isValidAmount(1.5)).toBe(false)
    expect(isValidAmount('100')).toBe(false)
  })
})
