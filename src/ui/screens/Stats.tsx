import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import { formatWon } from '../../domain/money'
import { addMonths, firstDayOf, lastDayOf, monthKeyOf } from '../../domain/month'
import { categoryShares, monthlyTrend } from '../../domain/stats'
import { CharacterSlot } from '../components/CharacterSlot'
import { BarChart, colorAt, DonutChart } from '../components/charts'
import { MonthPicker } from '../components/MonthPicker'

export function Stats() {
  const { today, meta } = useApp()
  const current = monthKeyOf(today)
  const [month, setMonth] = useState(current)
  const shown = month > current ? current : month
  const from = addMonths(shown, -5)
  const txs = useLiveQuery(
    () => db.transactions.where('date').between(firstDayOf(from), lastDayOf(shown), true, true).toArray(),
    [from, shown],
  )
  const cats = useLiveQuery(() => db.categories.toArray(), [], [])
  if (!txs) return <main className="screen" />

  const shares = categoryShares(shown, txs, cats)
  const total = shares.reduce((s, x) => s + x.amount, 0)
  const trend = monthlyTrend(shown, 6, txs)

  return (
    <main className="screen stats">
      <MonthPicker month={shown} min={meta.firstMonth!} max={current} onChange={setMonth} />
      <section className="card">
        <h2>카테고리별 지출</h2>
        {shares.length === 0 ? (
          <div className="empty">
            <CharacterSlot slot="empty" size={80} />
            <p>이 달에는 지출이 없어요.</p>
          </div>
        ) : (
          <>
            <DonutChart shares={shares} total={total} />
            <ul className="legend">
              {shares.map((s, i) => (
                <li key={s.categoryId}>
                  <span className="dot" style={{ background: colorAt(i) }} />
                  <span className="legend-name">
                    {s.icon} {s.name}
                  </span>
                  <span className="legend-pct">{Math.round(s.ratio * 100)}%</span>
                  <span className="legend-amount">{formatWon(s.amount)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section className="card">
        <h2>최근 6개월 지출</h2>
        <BarChart data={trend} highlight={shown} />
      </section>
    </main>
  )
}
