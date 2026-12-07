import type { Allowance, Transaction } from './types'
import { monthKeyOf } from './month'

/** Allowance for a month: the latest entry whose effectiveFrom is on or before it (0 if none). */
export function allowanceFor(month: string, allowances: readonly Allowance[]): number {
  let best: Allowance | undefined
  for (const a of allowances) {
    if (a.effectiveFrom <= month && (!best || a.effectiveFrom > best.effectiveFrom)) best = a
  }
  return best?.amount ?? 0
}

export function monthTotals(month: string, txs: readonly Transaction[]): { income: number; expense: number } {
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (monthKeyOf(t.date) !== month) continue
    if (t.kind === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense }
}

export interface MonthBalance {
  allowance: number
  income: number
  expense: number
  /** May be negative (overspent). */
  balance: number
}

export function monthBalance(
  month: string,
  allowances: readonly Allowance[],
  txs: readonly Transaction[],
): MonthBalance {
  const allowance = allowanceFor(month, allowances)
  const { income, expense } = monthTotals(month, txs)
  return { allowance, income, expense, balance: allowance + income - expense }
}
