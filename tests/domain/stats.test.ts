import { describe, expect, it } from 'vitest'
import { categoryShares, monthlyTrend } from '../../src/domain/stats'
import type { Category } from '../../src/domain/types'
import { tx } from '../helpers'

const cats: Category[] = [
  { id: 1, kind: 'expense', name: '식비', icon: '🍚', order: 0, archived: false },
  { id: 2, kind: 'expense', name: '카페', icon: '☕', order: 1, archived: true },
  { id: 3, kind: 'income', name: '선물', icon: '💝', order: 0, archived: false },
]

describe('categoryShares', () => {
  it('groups expenses of the month, includes archived categories, sorted by amount', () => {
    const txs = [
      tx({ date: '2026-12-01', amount: 3000, categoryId: 1 }),
      tx({ date: '2026-12-02', amount: 9000, categoryId: 2 }),
      tx({ date: '2026-12-03', amount: 50_000, categoryId: 3, kind: 'income' }),
      tx({ date: '2026-11-30', amount: 70_000, categoryId: 1 }),
    ]
    const shares = categoryShares('2026-12', txs, cats)
    expect(shares.map((s) => [s.name, s.amount, s.ratio])).toEqual([
      ['카페', 9000, 0.75],
      ['식비', 3000, 0.25],
    ])
  })
  it('is empty without expenses', () => {
    expect(categoryShares('2026-12', [], cats)).toEqual([])
  })
})

describe('monthlyTrend', () => {
  it('returns n months oldest first with zeros for empty months', () => {
    const txs = [
      tx({ date: '2026-12-01', amount: 1000 }),
      tx({ date: '2026-10-15', amount: 2000 }),
      tx({ date: '2026-10-16', amount: 500, kind: 'income' }),
      tx({ date: '2026-06-01', amount: 9999 }),
    ]
    expect(monthlyTrend('2026-12', 6, txs)).toEqual([
      { month: '2026-07', expense: 0 },
      { month: '2026-08', expense: 0 },
      { month: '2026-09', expense: 0 },
      { month: '2026-10', expense: 2000 },
      { month: '2026-11', expense: 0 },
      { month: '2026-12', expense: 1000 },
    ])
  })
})
