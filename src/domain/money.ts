export const MAX_AMOUNT = 9_999_999

export function formatWon(n: number, opts: { sign?: boolean } = {}): string {
  const abs = Math.abs(n).toLocaleString('ko-KR')
  if (n < 0) return `−${abs}원`
  if (opts.sign && n > 0) return `+${abs}원`
  return `${abs}원`
}

export const isValidAmount = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= MAX_AMOUNT

/** Keypad input: append digits; input that would exceed MAX_AMOUNT is ignored. */
export function pushDigits(current: number, digits: string): number {
  const next = Number(`${current === 0 ? '' : current}${digits}`.replace(/^0+/, '') || '0')
  return next > MAX_AMOUNT ? current : next
}

export const popDigit = (current: number): number => Math.floor(current / 10)
