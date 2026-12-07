import type { Allowance, Meta, MonthClosing, Transaction } from './types'
import { monthBalance } from './balance'
import { nextMonth } from './month'

/**
 * Months that must be closed: from the month after lastClosedMonth (never before
 * firstMonth) up to, but not including, the current month. Months skipped while the
 * app was not opened are closed too: their allowance counts as received (Q2).
 */
export function monthsToClose(meta: Pick<Meta, 'firstMonth' | 'lastClosedMonth'>, currentMonth: string): string[] {
  if (!meta.firstMonth) return []
  let month = meta.lastClosedMonth ? nextMonth(meta.lastClosedMonth) : meta.firstMonth
  if (month < meta.firstMonth) month = meta.firstMonth
  const out: string[] = []
  for (; month < currentMonth; month = nextMonth(month)) out.push(month)
  return out
}

export function closeMonth(
  month: string,
  allowances: readonly Allowance[],
  txs: readonly Transaction[],
  now: number,
): MonthClosing {
  const b = monthBalance(month, allowances, txs)
  return {
    monthKey: month,
    allowance: b.allowance,
    income: b.income,
    expense: b.expense,
    remainder: b.balance,
    closedAt: now,
  }
}

/** Accumulated savings; negative is allowed (Q5). */
export const savingsTotal = (closings: readonly MonthClosing[]): number =>
  closings.reduce((sum, c) => sum + c.remainder, 0)

/** Closings the user has not seen yet (shown once on the home screen after a month change). */
export function unseenClosings(
  meta: Pick<Meta, 'lastSeenMonth'>,
  closings: readonly MonthClosing[],
  currentMonth: string,
): MonthClosing[] {
  const seen = meta.lastSeenMonth ?? currentMonth
  return closings
    .filter((c) => c.monthKey >= seen && c.monthKey < currentMonth)
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
}
