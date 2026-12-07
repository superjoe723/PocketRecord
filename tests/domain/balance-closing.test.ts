import { describe, expect, it } from 'vitest'
import { allowanceFor, monthBalance } from '../../src/domain/balance'
import { closeMonth, monthsToClose, savingsTotal, unseenClosings } from '../../src/domain/closing'
import { tx } from '../helpers'

const allowances = [
  { effectiveFrom: '2026-10', amount: 300_000 },
  { effectiveFrom: '2027-01', amount: 350_000 },
]

describe('allowanceFor', () => {
  it('uses the latest entry on or before the month', () => {
    expect(allowanceFor('2026-09', allowances)).toBe(0)
    expect(allowanceFor('2026-10', allowances)).toBe(300_000)
    expect(allowanceFor('2026-12', allowances)).toBe(300_000)
    expect(allowanceFor('2027-01', allowances)).toBe(350_000)
    expect(allowanceFor('2027-06', allowances)).toBe(350_000)
  })
})

describe('monthBalance', () => {
  it('is allowance + income - expense for that month only, and may go negative', () => {
    const txs = [
      tx({ date: '2026-11-01', amount: 100_000 }),
      tx({ date: '2026-11-30', amount: 50_000, kind: 'income' }),
      tx({ date: '2026-12-01', amount: 999 }),
    ]
    expect(monthBalance('2026-11', allowances, txs)).toEqual({
      allowance: 300_000,
      income: 50_000,
      expense: 100_000,
      balance: 250_000,
    })
    const over = [tx({ date: '2026-11-05', amount: 400_000 })]
    expect(monthBalance('2026-11', allowances, over).balance).toBe(-100_000)
  })
})

describe('monthsToClose', () => {
  it('closes nothing before first use and nothing for the current month', () => {
    expect(monthsToClose({}, '2026-12')).toEqual([])
    expect(monthsToClose({ firstMonth: '2026-12', lastClosedMonth: '2026-11' }, '2026-12')).toEqual([])
  })
  it('closes every skipped month in order (Q2)', () => {
    expect(monthsToClose({ firstMonth: '2026-10', lastClosedMonth: '2026-09' }, '2027-02')).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
    ])
  })
  it('never closes months before firstMonth', () => {
    expect(monthsToClose({ firstMonth: '2026-10' }, '2026-12')).toEqual(['2026-10', '2026-11'])
    expect(monthsToClose({ firstMonth: '2026-10', lastClosedMonth: '2025-01' }, '2026-11')).toEqual(['2026-10'])
  })
})

describe('closeMonth / savings', () => {
  it('a skipped month with no spending saves the full allowance', () => {
    const c = closeMonth('2026-11', allowances, [], 1)
    expect(c).toEqual({
      monthKey: '2026-11',
      allowance: 300_000,
      income: 0,
      expense: 0,
      remainder: 300_000,
      closedAt: 1,
    })
  })
  it('savings accumulate and can be negative (Q5)', () => {
    const closings = [
      closeMonth('2026-10', allowances, [tx({ date: '2026-10-03', amount: 250_000 })], 1),
      closeMonth('2026-11', allowances, [tx({ date: '2026-11-03', amount: 420_000 })], 1),
    ]
    expect(closings.map((c) => c.remainder)).toEqual([50_000, -120_000])
    expect(savingsTotal(closings)).toBe(-70_000)
  })
})

describe('unseenClosings (month summary shown once)', () => {
  const closings = [
    closeMonth('2026-10', allowances, [], 1),
    closeMonth('2026-11', allowances, [], 1),
    closeMonth('2026-12', allowances, [], 1),
  ]
  it('returns closings from lastSeenMonth up to before the current month', () => {
    expect(unseenClosings({ lastSeenMonth: '2026-11' }, closings, '2027-01').map((c) => c.monthKey)).toEqual([
      '2026-11',
      '2026-12',
    ])
  })
  it('returns nothing once the current month has been seen', () => {
    expect(unseenClosings({ lastSeenMonth: '2027-01' }, closings, '2027-01')).toEqual([])
    expect(unseenClosings({}, closings, '2027-01')).toEqual([])
  })
})
