import { describe, expect, it } from 'vitest'
import {
  addMonths,
  daysBetween,
  formatDate,
  formatMonth,
  isValidDate,
  isValidMonth,
  lastDayOf,
  monthKeyOf,
  nextMonth,
  prevMonth,
  todayKst,
} from '../../src/domain/month'
import { kstTime } from '../helpers'

describe('todayKst (Korea time regardless of device TZ)', () => {
  it('uses KST around midnight', () => {
    expect(todayKst(kstTime('2026-12-31T23:30:00'))).toBe('2026-12-31')
    expect(todayKst(kstTime('2027-01-01T00:00:00'))).toBe('2027-01-01')
    // 2026-11-30 15:30 UTC is already Dec 1 in Korea
    expect(todayKst(Date.parse('2026-11-30T15:30:00Z'))).toBe('2026-12-01')
    expect(todayKst(Date.parse('2026-11-30T14:59:59Z'))).toBe('2026-11-30')
  })
})

describe('month arithmetic', () => {
  it('handles year boundaries', () => {
    expect(nextMonth('2026-12')).toBe('2027-01')
    expect(prevMonth('2027-01')).toBe('2026-12')
    expect(addMonths('2026-03', -5)).toBe('2025-10')
    expect(addMonths('2026-03', 14)).toBe('2027-05')
  })
  it('computes last days including leap years', () => {
    expect(lastDayOf('2026-02')).toBe('2026-02-28')
    expect(lastDayOf('2028-02')).toBe('2028-02-29')
    expect(lastDayOf('2026-12')).toBe('2026-12-31')
  })
  it('validates and formats', () => {
    expect(monthKeyOf('2026-12-07')).toBe('2026-12')
    expect(isValidMonth('2026-12')).toBe(true)
    expect(isValidMonth('2026-13')).toBe(false)
    expect(isValidDate('2026-02-29')).toBe(false)
    expect(isValidDate('2028-02-29')).toBe(true)
    expect(isValidDate('2026-1-01')).toBe(false)
    expect(formatMonth('2026-07')).toBe('2026년 7월')
    expect(formatDate('2026-12-07')).toBe('12월 7일 (월)')
    expect(daysBetween(0, 86_400_000 * 30 - 1)).toBe(29)
    expect(daysBetween(10, 0)).toBe(0)
  })
})
