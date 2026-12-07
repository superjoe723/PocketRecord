import type { Transaction } from '../src/domain/types'

let seq = 1
export function tx(p: Partial<Transaction> & Pick<Transaction, 'date' | 'amount'>): Transaction {
  return { id: seq++, kind: 'expense', categoryId: 1, memo: '', createdAt: 0, updatedAt: 0, ...p }
}

/** Epoch ms for a wall-clock time in Korea (UTC+9, no DST). */
export const kstTime = (iso: string) => Date.parse(`${iso}+09:00`)
