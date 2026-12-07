import type { BackupData } from '../domain/backup'
import { closeMonth, monthsToClose } from '../domain/closing'
import { isValidAmount, MAX_AMOUNT } from '../domain/money'
import { firstDayOf, isValidDate, lastDayOf, monthKeyOf, nextMonth, prevMonth } from '../domain/month'
import type { Category, Kind, Meta, Transaction, TransactionInput } from '../domain/types'
import type { PocketDB } from './db'
import { DEFAULT_CATEGORIES } from './seed'

export class ValidationError extends Error {}

// --- meta ----------------------------------------------------------------------------
export async function getMeta(db: PocketDB): Promise<Meta> {
  const rows = await db.meta.toArray()
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Meta
}

export async function setMeta(db: PocketDB, patch: Partial<Meta>): Promise<void> {
  const rows = Object.entries(patch)
    .filter(([, v]) => v !== undefined)
    .map(([key, value]) => ({ key, value }))
  await db.meta.bulkPut(rows)
}

// --- first use -----------------------------------------------------------------------
export async function setupFirstUse(db: PocketDB, allowance: number, today: string): Promise<void> {
  if (!isValidAmount(allowance)) throw new ValidationError('용돈 금액을 입력해 주세요.')
  const month = monthKeyOf(today)
  await db.transaction('rw', db.allTables, async () => {
    const meta = await getMeta(db)
    if (meta.firstMonth) return
    if ((await db.categories.count()) === 0) await db.categories.bulkAdd(DEFAULT_CATEGORIES.map((c) => ({ ...c })))
    await db.allowances.put({ effectiveFrom: month, amount: allowance })
    await setMeta(db, { firstMonth: month, lastClosedMonth: prevMonth(month), lastSeenMonth: month })
  })
}

// --- month closing (FN-06) -------------------------------------------------------------
const txsInMonth = (db: PocketDB, month: string) =>
  db.transactions.where('date').between(firstDayOf(month), lastDayOf(month), true, true).toArray()

/** Closes every month before the current one that is not closed yet. Safe to call repeatedly. */
export async function runClosing(db: PocketDB, today: string, now: number = Date.now()): Promise<string[]> {
  return db.transaction('rw', db.allTables, async () => {
    const meta = await getMeta(db)
    const months = monthsToClose(meta, monthKeyOf(today))
    if (months.length === 0) return []
    const allowances = await db.allowances.toArray()
    for (const month of months) {
      await db.closings.put(closeMonth(month, allowances, await txsInMonth(db, month), now))
    }
    await setMeta(db, { lastClosedMonth: months[months.length - 1] })
    return months
  })
}

/** Recomputes an already closed month after its transactions changed (Q4). */
async function recomputeClosing(db: PocketDB, month: string, now: number = Date.now()): Promise<void> {
  const meta = await getMeta(db)
  if (!meta.firstMonth || !meta.lastClosedMonth) return
  if (month < meta.firstMonth || month > meta.lastClosedMonth) return
  const allowances = await db.allowances.toArray()
  await db.closings.put(closeMonth(month, allowances, await txsInMonth(db, month), now))
}

// --- transactions -----------------------------------------------------------------------
async function validateInput(db: PocketDB, input: TransactionInput, today: string, allowArchivedId?: number) {
  if (!isValidAmount(input.amount))
    throw new ValidationError(`금액은 1원부터 ${MAX_AMOUNT.toLocaleString('ko-KR')}원까지예요.`)
  const meta = await getMeta(db)
  if (!meta.firstMonth) throw new ValidationError('먼저 용돈을 설정해 주세요.')
  if (!isValidDate(input.date) || input.date < firstDayOf(meta.firstMonth) || input.date > today)
    throw new ValidationError('날짜는 사용 시작 달 1일부터 오늘까지 고를 수 있어요.')
  const cat = await db.categories.get(input.categoryId)
  if (!cat || cat.kind !== input.kind) throw new ValidationError('카테고리를 골라 주세요.')
  if (cat.archived && cat.id !== allowArchivedId)
    throw new ValidationError('숨긴 카테고리예요. 다른 카테고리를 골라 주세요.')
}

const clean = (input: TransactionInput): TransactionInput => ({
  kind: input.kind,
  amount: input.amount,
  categoryId: input.categoryId,
  date: input.date,
  memo: input.memo.trim().slice(0, 100),
})

export async function addTransaction(
  db: PocketDB,
  input: TransactionInput,
  today: string,
  now: number = Date.now(),
): Promise<number> {
  return db.transaction('rw', db.allTables, async () => {
    await validateInput(db, input, today)
    const id = await db.transactions.add({ ...clean(input), createdAt: now, updatedAt: now })
    await recomputeClosing(db, monthKeyOf(input.date), now)
    return id
  })
}

/** Returns the previous version, for undo. */
export async function updateTransaction(
  db: PocketDB,
  id: number,
  input: TransactionInput,
  today: string,
  now: number = Date.now(),
): Promise<Transaction> {
  return db.transaction('rw', db.allTables, async () => {
    const prev = await db.transactions.get(id)
    if (!prev) throw new ValidationError('내역을 찾을 수 없어요.')
    // Editing an entry whose category was hidden later must still be possible.
    await validateInput(db, input, today, prev.categoryId)
    await db.transactions.put({ ...prev, ...clean(input), id, updatedAt: now })
    await recomputeClosing(db, monthKeyOf(prev.date), now)
    if (monthKeyOf(input.date) !== monthKeyOf(prev.date)) await recomputeClosing(db, monthKeyOf(input.date), now)
    return prev
  })
}

/** Returns the deleted transaction, for undo. */
export async function deleteTransaction(db: PocketDB, id: number, now: number = Date.now()): Promise<Transaction> {
  return db.transaction('rw', db.allTables, async () => {
    const prev = await db.transactions.get(id)
    if (!prev) throw new ValidationError('내역을 찾을 수 없어요.')
    await db.transactions.delete(id)
    await recomputeClosing(db, monthKeyOf(prev.date), now)
    return prev
  })
}

/** Undo (FN-10): puts a previous version back exactly as it was. */
export async function restoreTransaction(db: PocketDB, tx: Transaction, now: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.allTables, async () => {
    const current = tx.id !== undefined ? await db.transactions.get(tx.id) : undefined
    await db.transactions.put(tx)
    await recomputeClosing(db, monthKeyOf(tx.date), now)
    if (current && monthKeyOf(current.date) !== monthKeyOf(tx.date))
      await recomputeClosing(db, monthKeyOf(current.date), now)
  })
}

// --- allowance (FN-07, Q3) ------------------------------------------------------------------
export type AllowanceScope = 'this' | 'next'

/**
 * Sets the allowance from this month or from next month. Later scheduled changes are
 * replaced. Closed months are never affected (only the current or a future month changes).
 */
export async function setAllowance(
  db: PocketDB,
  amount: number,
  scope: AllowanceScope,
  today: string,
): Promise<string> {
  if (!isValidAmount(amount)) throw new ValidationError('용돈 금액을 입력해 주세요.')
  const month = monthKeyOf(today)
  const from = scope === 'this' ? month : nextMonth(month)
  await db.transaction('rw', db.allowances, async () => {
    await db.allowances.where('effectiveFrom').above(from).delete()
    await db.allowances.put({ effectiveFrom: from, amount })
  })
  return from
}

// --- categories (FN-04, V3) -----------------------------------------------------------------
const validName = (name: string) => {
  const n = name.trim()
  if (!n) throw new ValidationError('이름을 입력해 주세요.')
  if ([...n].length > 12) throw new ValidationError('이름은 12자까지 쓸 수 있어요.')
  return n
}

async function ensureUniqueName(db: PocketDB, kind: Kind, name: string, exceptId?: number) {
  const same = await db.categories
    .where('kind')
    .equals(kind)
    .filter((c) => !c.archived && c.name === name && c.id !== exceptId)
    .count()
  if (same) throw new ValidationError('같은 이름의 카테고리가 있어요.')
}

export async function addCategory(db: PocketDB, kind: Kind, name: string, icon: string): Promise<number> {
  return db.transaction('rw', db.categories, async () => {
    const n = validName(name)
    await ensureUniqueName(db, kind, n)
    const all = await db.categories.where('kind').equals(kind).toArray()
    const order = all.reduce((max, c) => Math.max(max, c.order), -1) + 1
    return db.categories.add({ kind, name: n, icon: icon.trim() || '🏷️', order, archived: false })
  })
}

export async function updateCategory(db: PocketDB, id: number, name: string, icon: string): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const cat = await db.categories.get(id)
    if (!cat) throw new ValidationError('카테고리를 찾을 수 없어요.')
    const n = validName(name)
    await ensureUniqueName(db, cat.kind, n, id)
    await db.categories.update(id, { name: n, icon: icon.trim() || cat.icon })
  })
}

/** V3: hide when it has transactions, delete otherwise. */
export async function removeCategory(db: PocketDB, id: number): Promise<'archived' | 'deleted'> {
  return db.transaction('rw', db.categories, db.transactions, async () => {
    const used = await db.transactions.where('categoryId').equals(id).count()
    if (used > 0) {
      await db.categories.update(id, { archived: true })
      return 'archived'
    }
    await db.categories.delete(id)
    return 'deleted'
  })
}

export async function unarchiveCategory(db: PocketDB, id: number): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const cat = await db.categories.get(id)
    if (!cat) return
    await ensureUniqueName(db, cat.kind, cat.name, id)
    const all = await db.categories.where('kind').equals(cat.kind).toArray()
    const order = all.reduce((max, c) => Math.max(max, c.order), -1) + 1
    await db.categories.update(id, { archived: false, order })
  })
}

export async function moveCategory(db: PocketDB, id: number, dir: -1 | 1): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const cat = await db.categories.get(id)
    if (!cat) return
    const list = (await db.categories.where('kind').equals(cat.kind).toArray())
      .filter((c) => !c.archived)
      .sort((a, b) => a.order - b.order)
    const i = list.findIndex((c) => c.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    await Promise.all(list.map((c, order) => db.categories.update(c.id!, { order })))
  })
}

export const sortCategories = (cats: Category[]) => [...cats].sort((a, b) => a.order - b.order || a.id! - b.id!)

// --- backup (FN-08, FN-11) --------------------------------------------------------------------
export async function exportData(db: PocketDB): Promise<BackupData | null> {
  return db.transaction('r', db.allTables, async () => {
    const meta = await getMeta(db)
    if (!meta.firstMonth) return null
    return {
      meta: { firstMonth: meta.firstMonth, ...(meta.lastClosedMonth ? { lastClosedMonth: meta.lastClosedMonth } : {}) },
      allowances: await db.allowances.orderBy('effectiveFrom').toArray(),
      categories: await db.categories.toArray(),
      transactions: await db.transactions.orderBy('id').toArray(),
    }
  })
}

export const markBackedUp = (db: PocketDB, now: number = Date.now()) => setMeta(db, { lastBackupAt: now })

/** Replaces all data with a validated backup, then recomputes every closing. */
export async function importData(
  db: PocketDB,
  data: BackupData,
  exportedAt: string,
  today: string,
  now: number = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()))
    await db.categories.bulkAdd(data.categories)
    await db.transactions.bulkAdd(data.transactions)
    await db.allowances.bulkAdd(data.allowances)
    const backedUpAt = Date.parse(exportedAt)
    await setMeta(db, {
      firstMonth: data.meta.firstMonth,
      lastClosedMonth: prevMonth(data.meta.firstMonth),
      lastSeenMonth: monthKeyOf(today),
      lastBackupAt: Number.isFinite(backedUpAt) ? backedUpAt : now,
    })
    await runClosing(db, today, now)
  })
}
