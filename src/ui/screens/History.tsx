import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import { monthBalance } from '../../domain/balance'
import { formatWon } from '../../domain/money'
import { firstDayOf, formatDate, lastDayOf, monthKeyOf } from '../../domain/month'
import type { Transaction } from '../../domain/types'
import { CharacterSlot } from '../components/CharacterSlot'
import { MonthPicker } from '../components/MonthPicker'
import { TxRow } from '../components/TxRow'

export function History() {
  const { today, meta, openInput } = useApp()
  const current = monthKeyOf(today)
  const [month, setMonth] = useState(current)
  const shown = month > current ? current : month
  const txs = useLiveQuery(
    () => db.transactions.where('date').between(firstDayOf(shown), lastDayOf(shown), true, true).toArray(),
    [shown],
  )
  const allowances = useLiveQuery(() => db.allowances.toArray(), [], [])
  const closing = useLiveQuery(() => db.closings.get(shown), [shown])
  const cats = useLiveQuery(() => db.categories.toArray(), [], [])
  const catById = new Map(cats.map((c) => [c.id, c]))

  const groups = new Map<string, Transaction[]>()
  for (const t of [...(txs ?? [])].sort((a, b) => b.date.localeCompare(a.date) || b.id! - a.id!)) {
    groups.set(t.date, [...(groups.get(t.date) ?? []), t])
  }
  const b = monthBalance(shown, allowances, txs ?? [])

  return (
    <main className="screen history">
      <MonthPicker month={shown} min={meta.firstMonth!} max={current} onChange={setMonth} />
      <section className="card month-summary">
        <div className="summary-grid">
          <span>용돈</span>
          <span>{formatWon(b.allowance)}</span>
          <span>수입</span>
          <span className="income">{formatWon(b.income, { sign: true })}</span>
          <span>지출</span>
          <span className="expense">{formatWon(-b.expense)}</span>
          <span>남은 돈</span>
          <b data-testid="month-remainder">{formatWon(b.balance)}</b>
        </div>
        {closing && <p className="closed-note">마감됨 · 저축에 {formatWon(closing.remainder, { sign: true })} 반영</p>}
      </section>
      {txs && groups.size === 0 ? (
        <section className="empty">
          <CharacterSlot slot="empty" size={88} />
          <p>이 달에는 기록이 없어요.</p>
        </section>
      ) : (
        [...groups.entries()].map(([date, list]) => {
          const spent = list.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0)
          return (
            <section className="card day-group" key={date}>
              <div className="day-header">
                <span>{formatDate(date)}</span>
                {spent > 0 && <span className="muted">지출 {formatWon(spent)}</span>}
              </div>
              <div className="tx-list">
                {list.map((t) => (
                  <TxRow key={t.id} tx={t} category={catById.get(t.categoryId)} onClick={() => openInput(t)} />
                ))}
              </div>
            </section>
          )
        })
      )}
    </main>
  )
}
