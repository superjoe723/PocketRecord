import type { Category, Transaction } from './types'
import { addMonths, monthKeyOf } from './month'

export interface CategoryShare {
  categoryId: number
  name: string
  icon: string
  amount: number
  ratio: number
}

/** Expense per category for a month, largest first. Archived categories are included. */
export function categoryShares(month: string, txs: readonly Transaction[], cats: readonly Category[]): CategoryShare[] {
  const sums = new Map<number, number>()
  let total = 0
  for (const t of txs) {
    if (t.kind !== 'expense' || monthKeyOf(t.date) !== month) continue
    sums.set(t.categoryId, (sums.get(t.categoryId) ?? 0) + t.amount)
    total += t.amount
  }
  const byId = new Map(cats.map((c) => [c.id, c]))
  return [...sums.entries()]
    .map(([categoryId, amount]) => {
      const c = byId.get(categoryId)
      return {
        categoryId,
        name: c?.name ?? '알 수 없음',
        icon: c?.icon ?? '❔',
        amount,
        ratio: total ? amount / total : 0,
      }
    })
    .sort((a, b) => b.amount - a.amount || a.categoryId - b.categoryId)
}

/** Expense totals for the n months ending at endMonth (oldest first); months without data are 0. */
export function monthlyTrend(
  endMonth: string,
  n: number,
  txs: readonly Transaction[],
): { month: string; expense: number }[] {
  const months = Array.from({ length: n }, (_, i) => addMonths(endMonth, i - (n - 1)))
  const sums = new Map(months.map((m) => [m, 0]))
  for (const t of txs) {
    if (t.kind !== 'expense') continue
    const m = monthKeyOf(t.date)
    if (sums.has(m)) sums.set(m, sums.get(m)! + t.amount)
  }
  return months.map((month) => ({ month, expense: sums.get(month)! }))
}
