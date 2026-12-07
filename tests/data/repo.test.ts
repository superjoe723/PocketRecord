import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PocketDB } from '../../src/data/db'
import {
  addCategory,
  addTransaction,
  deleteTransaction,
  exportData,
  getMeta,
  importData,
  markBackedUp,
  moveCategory,
  removeCategory,
  restoreTransaction,
  runClosing,
  setAllowance,
  setupFirstUse,
  sortCategories,
  unarchiveCategory,
  updateTransaction,
  ValidationError,
} from '../../src/data/repo'
import { parseBackup, serializeBackup } from '../../src/domain/backup'
import { savingsTotal } from '../../src/domain/closing'
import type { TransactionInput } from '../../src/domain/types'

let db: PocketDB
let n = 0
beforeEach(async () => {
  db = new PocketDB(`test-${n++}`)
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

const food = async () => (await db.categories.where('kind').equals('expense').first())!.id!
const giftIncome = async () => (await db.categories.where('kind').equals('income').first())!.id!
const input = async (
  p: Partial<TransactionInput> & Pick<TransactionInput, 'date' | 'amount'>,
): Promise<TransactionInput> => ({
  kind: 'expense',
  categoryId: await food(),
  memo: '',
  ...p,
})
const closing = (m: string) => db.closings.get(m)

describe('first use', () => {
  it('seeds default categories (Q6, Q7) and the allowance from this month', async () => {
    await setupFirstUse(db, 300_000, '2026-11-20')
    const cats = await db.categories.toArray()
    expect(cats.filter((c) => c.kind === 'expense').map((c) => c.name)).toEqual([
      '식비',
      '카페·간식',
      '쇼핑',
      '교통',
      '문화·취미',
      '미용',
      '선물·경조사',
      '기타',
    ])
    expect(cats.filter((c) => c.kind === 'income').map((c) => c.name)).toEqual(['선물', '환급', '기타 수입'])
    expect(await db.allowances.toArray()).toEqual([{ effectiveFrom: '2026-11', amount: 300_000 }])
    expect(await getMeta(db)).toMatchObject({
      firstMonth: '2026-11',
      lastClosedMonth: '2026-10',
      lastSeenMonth: '2026-11',
    })
  })
  it('rejects a zero allowance and is idempotent', async () => {
    await expect(setupFirstUse(db, 0, '2026-11-20')).rejects.toBeInstanceOf(ValidationError)
    await setupFirstUse(db, 100, '2026-11-20')
    await setupFirstUse(db, 200, '2026-12-20')
    expect(await db.allowances.count()).toBe(1)
    expect(await db.categories.count()).toBe(11)
  })
})

describe('transactions', () => {
  beforeEach(() => setupFirstUse(db, 300_000, '2026-11-20'))

  it('validates date range: first month day 1 to today (V1), amount (V2), category', async () => {
    await expect(addTransaction(db, await input({ date: '2026-10-31', amount: 1 }), '2026-11-20')).rejects.toThrow(
      '날짜',
    )
    await expect(addTransaction(db, await input({ date: '2026-11-21', amount: 1 }), '2026-11-20')).rejects.toThrow(
      '날짜',
    )
    await expect(
      addTransaction(db, await input({ date: '2026-11-20', amount: 10_000_000 }), '2026-11-20'),
    ).rejects.toThrow('금액')
    await expect(
      addTransaction(
        db,
        await input({ date: '2026-11-20', amount: 100, categoryId: await giftIncome() }),
        '2026-11-20',
      ),
    ).rejects.toThrow('카테고리')
    const id = await addTransaction(
      db,
      await input({ date: '2026-11-01', amount: 9_999_999, memo: '  메모  ' }),
      '2026-11-20',
    )
    expect(await db.transactions.get(id)).toMatchObject({ amount: 9_999_999, memo: '메모', date: '2026-11-01' })
  })

  it('update and delete return the previous version and restore undoes them (FN-10)', async () => {
    const id = await addTransaction(db, await input({ date: '2026-11-05', amount: 5000 }), '2026-11-20', 10)
    const before = await db.transactions.get(id)
    const prev = await updateTransaction(db, id, await input({ date: '2026-11-06', amount: 7000 }), '2026-11-20', 20)
    expect(prev).toEqual(before)
    expect((await db.transactions.get(id))!.amount).toBe(7000)
    await restoreTransaction(db, prev)
    expect(await db.transactions.get(id)).toEqual(before)

    const deleted = await deleteTransaction(db, id)
    expect(await db.transactions.get(id)).toBeUndefined()
    await restoreTransaction(db, deleted)
    expect(await db.transactions.get(id)).toEqual(before)
  })
})

describe('month closing (FN-06)', () => {
  beforeEach(() => setupFirstUse(db, 300_000, '2026-11-20'))

  it('closes the previous month on the first day of a new month and only once', async () => {
    await addTransaction(db, await input({ date: '2026-11-10', amount: 100_000 }), '2026-11-20')
    await addTransaction(
      db,
      await input({ date: '2026-11-11', amount: 20_000, kind: 'income', categoryId: await giftIncome() }),
      '2026-11-20',
    )
    expect(await runClosing(db, '2026-11-30')).toEqual([])
    expect(await runClosing(db, '2026-12-01')).toEqual(['2026-11'])
    expect(await runClosing(db, '2026-12-01')).toEqual([])
    expect(await closing('2026-11')).toMatchObject({
      allowance: 300_000,
      income: 20_000,
      expense: 100_000,
      remainder: 220_000,
    })
    expect((await getMeta(db)).lastClosedMonth).toBe('2026-11')
  })

  it('closes skipped months with the allowance as savings (Q2)', async () => {
    expect(await runClosing(db, '2027-02-03')).toEqual(['2026-11', '2026-12', '2027-01'])
    expect(savingsTotal(await db.closings.toArray())).toBe(900_000)
  })

  it('recomputes a closed month when its transactions change, including undo (Q4)', async () => {
    await runClosing(db, '2026-12-01')
    const today = '2026-12-02'
    const id = await addTransaction(db, await input({ date: '2026-11-30', amount: 50_000 }), today)
    expect((await closing('2026-11'))!.remainder).toBe(250_000)
    const prev = await updateTransaction(db, id, await input({ date: '2026-11-30', amount: 80_000 }), today)
    expect((await closing('2026-11'))!.remainder).toBe(220_000)
    // moving it into the current (open) month frees the closed month
    await updateTransaction(db, id, await input({ date: '2026-12-01', amount: 80_000 }), today)
    expect((await closing('2026-11'))!.remainder).toBe(300_000)
    expect(await closing('2026-12')).toBeUndefined()
    await restoreTransaction(db, prev)
    expect((await closing('2026-11'))!.remainder).toBe(250_000)
    const deleted = await deleteTransaction(db, id)
    expect((await closing('2026-11'))!.remainder).toBe(300_000)
    await restoreTransaction(db, deleted)
    expect((await closing('2026-11'))!.remainder).toBe(250_000)
  })

  it('allows negative savings (Q5)', async () => {
    await addTransaction(db, await input({ date: '2026-11-10', amount: 450_000 }), '2026-11-20')
    await runClosing(db, '2026-12-01')
    expect(savingsTotal(await db.closings.toArray())).toBe(-150_000)
  })
})

describe('allowance changes (Q3)', () => {
  beforeEach(() => setupFirstUse(db, 300_000, '2026-11-20'))

  it('"from next month" keeps the current and closed months unchanged', async () => {
    expect(await setAllowance(db, 350_000, 'next', '2026-11-25')).toBe('2026-12')
    await runClosing(db, '2027-01-02')
    expect((await closing('2026-11'))!.allowance).toBe(300_000)
    expect((await closing('2026-12'))!.allowance).toBe(350_000)
  })

  it('"from this month" applies now, replaces later schedules, and never touches closed months', async () => {
    await runClosing(db, '2026-12-01')
    await setAllowance(db, 500_000, 'next', '2026-12-05')
    await setAllowance(db, 400_000, 'this', '2026-12-06')
    expect(await db.allowances.orderBy('effectiveFrom').toArray()).toEqual([
      { effectiveFrom: '2026-11', amount: 300_000 },
      { effectiveFrom: '2026-12', amount: 400_000 },
    ])
    expect((await closing('2026-11'))!.allowance).toBe(300_000)
  })
})

describe('categories (V3)', () => {
  beforeEach(() => setupFirstUse(db, 300_000, '2026-11-20'))

  it('hides a used category, deletes an unused one, and can show it again', async () => {
    const used = await food()
    await addTransaction(db, await input({ date: '2026-11-02', amount: 100 }), '2026-11-20')
    expect(await removeCategory(db, used)).toBe('archived')
    expect((await db.categories.get(used))!.archived).toBe(true)
    await expect(
      addTransaction(db, await input({ date: '2026-11-02', amount: 100, categoryId: used }), '2026-11-20'),
    ).rejects.toThrow('숨긴')
    const added = await addCategory(db, 'expense', '책', '📚')
    expect(await removeCategory(db, added)).toBe('deleted')
    expect(await db.categories.get(added)).toBeUndefined()
    await unarchiveCategory(db, used)
    expect((await db.categories.get(used))!.archived).toBe(false)
  })

  it('editing a transaction in a hidden category still works', async () => {
    const used = await food()
    const id = await addTransaction(db, await input({ date: '2026-11-02', amount: 100 }), '2026-11-20')
    await removeCategory(db, used)
    await updateTransaction(db, id, await input({ date: '2026-11-02', amount: 200, categoryId: used }), '2026-11-20')
    expect((await db.transactions.get(id))!.amount).toBe(200)
  })

  it('rejects duplicates and long names, reorders', async () => {
    await expect(addCategory(db, 'expense', '식비', '🍚')).rejects.toThrow('같은 이름')
    await expect(addCategory(db, 'expense', '열세글자열세글자열세글자열', '')).rejects.toThrow('12자')
    const before = sortCategories(
      (await db.categories.where('kind').equals('expense').toArray()).filter((c) => !c.archived),
    )
    await moveCategory(db, before[1].id!, -1)
    const after = sortCategories(
      (await db.categories.where('kind').equals('expense').toArray()).filter((c) => !c.archived),
    )
    expect(after.slice(0, 2).map((c) => c.name)).toEqual(['카페·간식', '식비'])
    await moveCategory(db, after[0].id!, -1) // no-op at the top
  })
})

describe('backup (FN-08)', () => {
  it('export → import into a fresh DB reproduces data and recomputes closings', async () => {
    await setupFirstUse(db, 300_000, '2026-10-05')
    await addTransaction(db, await input({ date: '2026-10-07', amount: 12_000, memo: '점심' }), '2026-10-07')
    await addTransaction(db, await input({ date: '2026-11-07', amount: 5_000 }), '2026-11-07')
    await removeCategory(db, await food())
    await runClosing(db, '2026-12-01')
    const data = (await exportData(db))!
    const text = serializeBackup(data, Date.parse('2026-12-01T01:00:00Z'))
    await markBackedUp(db, 123)
    expect((await getMeta(db)).lastBackupAt).toBe(123)

    const other = new PocketDB(`test-import-${n++}`)
    await setupFirstUse(other, 999, '2026-12-01') // existing data gets replaced
    const parsed = parseBackup(text)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    await importData(other, parsed.data, parsed.exportedAt, '2026-12-02')
    expect(await exportData(other)).toEqual(data)
    expect((await other.closings.toArray()).map((c) => [c.monthKey, c.remainder])).toEqual([
      ['2026-10', 288_000],
      ['2026-11', 295_000],
    ])
    expect(await getMeta(other)).toMatchObject({
      firstMonth: '2026-10',
      lastClosedMonth: '2026-11',
      lastSeenMonth: '2026-12',
      lastBackupAt: Date.parse('2026-12-01T01:00:00Z'),
    })
    await other.delete()
  })

  it('exportData is null before first use', async () => {
    expect(await exportData(db)).toBeNull()
  })
})
