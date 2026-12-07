import { describe, expect, it } from 'vitest'
import { backupFileName, parseBackup, serializeBackup, type BackupData } from '../../src/domain/backup'

const data: BackupData = {
  meta: { firstMonth: '2026-11', lastClosedMonth: '2026-11' },
  allowances: [{ effectiveFrom: '2026-11', amount: 300_000 }],
  categories: [
    { id: 1, kind: 'expense', name: '식비', icon: '🍚', order: 0, archived: false },
    { id: 2, kind: 'income', name: '선물', icon: '💝', order: 0, archived: true },
  ],
  transactions: [
    {
      id: 1,
      kind: 'expense',
      amount: 4500,
      categoryId: 1,
      date: '2026-11-03',
      memo: '점심',
      createdAt: 1,
      updatedAt: 2,
    },
    { id: 2, kind: 'income', amount: 20_000, categoryId: 2, date: '2026-12-01', memo: '', createdAt: 3, updatedAt: 3 },
  ],
}

describe('backup round trip', () => {
  it('serializes and parses back to the same data', () => {
    const text = serializeBackup(data, Date.parse('2026-12-07T00:00:00Z'))
    const parsed = parseBackup(text)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.data).toEqual(data)
      expect(parsed.exportedAt).toBe('2026-12-07T00:00:00.000Z')
    }
  })
  it('names the file by date', () => {
    expect(backupFileName('2026-12-07')).toBe('pocketrecord-backup-20261207.json')
  })
})

describe('parseBackup rejects invalid files without partial application', () => {
  const mutate = (fn: (d: Record<string, unknown>) => void) => {
    const obj = JSON.parse(serializeBackup(data, 0))
    fn(obj)
    return parseBackup(JSON.stringify(obj))
  }
  it('rejects non-JSON and foreign files', () => {
    expect(parseBackup('not json')).toEqual({ ok: false, errors: ['JSON 형식의 파일이 아니에요.'] })
    expect(parseBackup('{"app":"other"}')).toEqual({ ok: false, errors: ['용돈기입장 백업 파일이 아니에요.'] })
    expect(mutate((d) => (d.format = 2)).ok).toBe(false)
  })
  it('rejects broken fields', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mutating arbitrary JSON in tests
    const cases: Array<(d: Record<string, any>) => void> = [
      (d) => (d.meta.firstMonth = '2026-13'),
      (d) => (d.allowances = []),
      (d) => (d.allowances[0].amount = -1),
      (d) => (d.categories[0].id = 2),
      (d) => (d.transactions[0].amount = 10_000_000),
      (d) => (d.transactions[0].amount = 0),
      (d) => (d.transactions[0].categoryId = 99),
      (d) => (d.transactions[0].categoryId = 2),
      (d) => (d.transactions[0].date = '2026-02-30'),
      (d) => (d.transactions[0].date = '2026-10-31'),
      (d) => (d.transactions[1].id = 1),
      (d) => delete d.transactions,
    ]
    for (const c of cases) {
      const r = mutate(c)
      expect(r.ok, c.toString()).toBe(false)
      if (!r.ok) expect(r.errors.length).toBeGreaterThan(0)
    }
  })
})
