import type { Allowance, Category, Kind, Transaction } from './types'
import { firstDayOf, isValidDate, isValidMonth } from './month'
import { isValidAmount, MAX_AMOUNT } from './money'

export const BACKUP_APP = 'pocketrecord'
export const BACKUP_FORMAT = 1

export interface BackupData {
  meta: { firstMonth: string; lastClosedMonth?: string }
  allowances: Allowance[]
  categories: Category[]
  transactions: Transaction[]
}

export interface BackupFile extends BackupData {
  app: string
  format: number
  exportedAt: string
}

export type ParseResult = { ok: true; data: BackupData; exportedAt: string } | { ok: false; errors: string[] }

export function serializeBackup(data: BackupData, now: number): string {
  const file: BackupFile = { app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: new Date(now).toISOString(), ...data }
  return JSON.stringify(file, null, 2)
}

export const backupFileName = (today: string) => `pocketrecord-backup-${today.replace(/-/g, '')}.json`

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isKind = (v: unknown): v is Kind => v === 'expense' || v === 'income'
const isPosInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Validates a backup file. Nothing is applied unless the whole file is valid. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['JSON 형식의 파일이 아니에요.'] }
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP) return { ok: false, errors: ['용돈기입장 백업 파일이 아니에요.'] }
  if (raw.format !== BACKUP_FORMAT)
    return { ok: false, errors: [`지원하지 않는 백업 형식이에요 (format ${String(raw.format)}).`] }

  const errors: string[] = []
  const err = (msg: string) => {
    if (errors.length < 10) errors.push(msg)
  }

  const meta = raw.meta
  if (!isObj(meta) || !isValidMonth(meta.firstMonth)) err('meta.firstMonth가 올바르지 않아요.')
  if (isObj(meta) && meta.lastClosedMonth !== undefined && !isValidMonth(meta.lastClosedMonth))
    err('meta.lastClosedMonth가 올바르지 않아요.')
  const firstMonth = isObj(meta) && isValidMonth(meta.firstMonth) ? meta.firstMonth : undefined

  const allowances = Array.isArray(raw.allowances) ? raw.allowances : null
  if (!allowances || allowances.length === 0) err('용돈 설정이 없어요.')
  const seenFrom = new Set<string>()
  allowances?.forEach((a, i) => {
    if (!isObj(a) || !isValidMonth(a.effectiveFrom)) return err(`용돈 ${i + 1}: 적용 월이 올바르지 않아요.`)
    if (seenFrom.has(a.effectiveFrom)) err(`용돈 ${i + 1}: 적용 월이 중복돼요.`)
    seenFrom.add(a.effectiveFrom)
    if (!isNum(a.amount) || !Number.isInteger(a.amount) || a.amount < 0 || a.amount > MAX_AMOUNT)
      err(`용돈 ${i + 1}: 금액이 올바르지 않아요.`)
  })

  const categories = Array.isArray(raw.categories) ? raw.categories : null
  if (!categories) err('카테고리 목록이 없어요.')
  const catKinds = new Map<number, Kind>()
  categories?.forEach((c, i) => {
    if (!isObj(c) || !isPosInt(c.id)) return err(`카테고리 ${i + 1}: id가 올바르지 않아요.`)
    if (catKinds.has(c.id)) err(`카테고리 ${i + 1}: id가 중복돼요.`)
    if (!isKind(c.kind)) return err(`카테고리 ${i + 1}: 종류가 올바르지 않아요.`)
    if (typeof c.name !== 'string' || !c.name.trim()) err(`카테고리 ${i + 1}: 이름이 없어요.`)
    if (typeof c.icon !== 'string') err(`카테고리 ${i + 1}: 아이콘이 올바르지 않아요.`)
    if (!isNum(c.order)) err(`카테고리 ${i + 1}: 순서가 올바르지 않아요.`)
    if (typeof c.archived !== 'boolean') err(`카테고리 ${i + 1}: 숨김 여부가 올바르지 않아요.`)
    catKinds.set(c.id, c.kind)
  })

  const transactions = Array.isArray(raw.transactions) ? raw.transactions : null
  if (!transactions) err('내역 목록이 없어요.')
  const txIds = new Set<number>()
  transactions?.forEach((t, i) => {
    const label = `내역 ${i + 1}`
    if (!isObj(t) || !isPosInt(t.id)) return err(`${label}: id가 올바르지 않아요.`)
    if (txIds.has(t.id)) err(`${label}: id가 중복돼요.`)
    txIds.add(t.id)
    if (!isKind(t.kind)) err(`${label}: 종류가 올바르지 않아요.`)
    if (!isValidAmount(t.amount)) err(`${label}: 금액이 올바르지 않아요.`)
    if (!isPosInt(t.categoryId) || !catKinds.has(t.categoryId)) err(`${label}: 카테고리가 없어요.`)
    else if (catKinds.get(t.categoryId) !== t.kind) err(`${label}: 카테고리 종류가 맞지 않아요.`)
    if (!isValidDate(t.date)) err(`${label}: 날짜가 올바르지 않아요.`)
    else if (firstMonth && t.date < firstDayOf(firstMonth)) err(`${label}: 사용 시작 월 이전 날짜예요.`)
    if (typeof t.memo !== 'string') err(`${label}: 메모가 올바르지 않아요.`)
    if (!isNum(t.createdAt) || !isNum(t.updatedAt)) err(`${label}: 기록 시각이 올바르지 않아요.`)
  })

  if (errors.length) return { ok: false, errors }

  const m = meta as Record<string, unknown>
  return {
    ok: true,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    data: {
      meta: {
        firstMonth: m.firstMonth as string,
        ...(m.lastClosedMonth ? { lastClosedMonth: m.lastClosedMonth as string } : {}),
      },
      allowances: (allowances as Allowance[]).map((a) => ({ effectiveFrom: a.effectiveFrom, amount: a.amount })),
      categories: (categories as Category[]).map((c) => ({
        id: c.id,
        kind: c.kind,
        name: c.name,
        icon: c.icon,
        order: c.order,
        archived: c.archived,
      })),
      transactions: (transactions as Transaction[]).map((t) => ({
        id: t.id,
        kind: t.kind,
        amount: t.amount,
        categoryId: t.categoryId,
        date: t.date,
        memo: t.memo,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      })),
    },
  }
}
