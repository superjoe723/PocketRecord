// All calendar logic uses Korea time (Asia/Seoul), independent of the device time zone.
const KST = 'Asia/Seoul'
const dateParts = new Intl.DateTimeFormat('en-US', {
  timeZone: KST,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const pad = (n: number) => String(n).padStart(2, '0')

/** Today's date (YYYY-MM-DD) in Korea time. */
export function todayKst(now: number = Date.now()): string {
  const parts = dateParts.formatToParts(new Date(now))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

export const monthKeyOf = (date: string): string => date.slice(0, 7)

export function addMonths(monthKey: string, n: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const index = y * 12 + (m - 1) + n
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`
}

export const nextMonth = (monthKey: string) => addMonths(monthKey, 1)
export const prevMonth = (monthKey: string) => addMonths(monthKey, -1)

export const firstDayOf = (monthKey: string) => `${monthKey}-01`

export function lastDayOf(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return `${monthKey}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`
}

export function isValidMonth(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}$/.test(value)) return false
  const m = Number(value.slice(5, 7))
  return m >= 1 && m <= 12
}

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function formatMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return `${y}년 ${m}월`
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${m}월 ${d}일 (${wd})`
}

/** Whole days elapsed between two timestamps (floor, never negative). */
export function daysBetween(from: number, to: number): number {
  return Math.max(0, Math.floor((to - from) / 86_400_000))
}
