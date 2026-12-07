export type Kind = 'expense' | 'income'

export interface Transaction {
  id?: number
  kind: Kind
  /** Positive integer, KRW. */
  amount: number
  categoryId: number
  /** YYYY-MM-DD in Korea time. */
  date: string
  memo: string
  createdAt: number
  updatedAt: number
}

export interface Category {
  id?: number
  kind: Kind
  name: string
  /** Emoji (or a character slot key in the future). */
  icon: string
  order: number
  archived: boolean
}

export interface Allowance {
  /** YYYY-MM: the amount applies from this month until a later entry. */
  effectiveFrom: string
  amount: number
}

export interface MonthClosing {
  monthKey: string
  allowance: number
  income: number
  expense: number
  /** allowance + income - expense; added to (or, if negative, subtracted from) savings. */
  remainder: number
  closedAt: number
}

export interface Meta {
  firstMonth?: string
  lastClosedMonth?: string
  lastBackupAt?: number
  lastSeenMonth?: string
}

export interface TransactionInput {
  kind: Kind
  amount: number
  categoryId: number
  date: string
  memo: string
}
