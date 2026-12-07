import Dexie, { type Table } from 'dexie'
import type { Allowance, Category, MonthClosing, Transaction } from '../domain/types'

export interface MetaRow {
  key: string
  value: unknown
}

export const DB_NAME = 'pocketrecord'

export class PocketDB extends Dexie {
  transactions!: Table<Transaction, number>
  categories!: Table<Category, number>
  allowances!: Table<Allowance, string>
  closings!: Table<MonthClosing, string>
  meta!: Table<MetaRow, string>

  constructor(name: string = DB_NAME) {
    super(name)
    // Schema v1 (blueprint ch.14). Never edit this line once shipped:
    // add `this.version(2).stores({...}).upgrade(tx => ...)` below for changes.
    this.version(1).stores({
      transactions: '++id, date, [date+id], categoryId',
      categories: '++id, kind',
      allowances: 'effectiveFrom',
      closings: 'monthKey',
      meta: 'key',
    })
  }

  get allTables() {
    return [this.transactions, this.categories, this.allowances, this.closings, this.meta]
  }
}

export const db = new PocketDB()
