import { useLiveQuery } from 'dexie-react-hooks'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import { setMeta } from '../../data/repo'
import { monthBalance } from '../../domain/balance'
import { savingsTotal, unseenClosings } from '../../domain/closing'
import { formatWon } from '../../domain/money'
import { daysBetween, firstDayOf, formatMonth, lastDayOf, monthKeyOf } from '../../domain/month'
import { CharacterSlot } from '../components/CharacterSlot'
import { WalkingUsagi } from '../components/WalkingUsagi'
import { TxRow } from '../components/TxRow'

export const BACKUP_WARN_DAYS = 30 // V5

export function backupStatus(lastBackupAt: number | undefined, now = Date.now()) {
  if (!lastBackupAt) return { text: '아직 백업한 적이 없어요', warn: true }
  const days = daysBetween(lastBackupAt, now)
  return { text: days === 0 ? '마지막 백업: 오늘' : `마지막 백업: ${days}일 전`, warn: days >= BACKUP_WARN_DAYS }
}

export function Home() {
  const { today, meta, openInput, setTab } = useApp()
  const month = monthKeyOf(today)
  const allowances = useLiveQuery(() => db.allowances.toArray(), [], [])
  const monthTxs = useLiveQuery(
    () => db.transactions.where('date').between(firstDayOf(month), lastDayOf(month), true, true).toArray(),
    [month],
  )
  const closings = useLiveQuery(() => db.closings.toArray(), [], [])
  const recent = useLiveQuery(() => db.transactions.orderBy('[date+id]').reverse().limit(5).toArray(), [], [])
  const cats = useLiveQuery(() => db.categories.toArray(), [], [])
  if (!monthTxs) return <main className="screen" />

  const b = monthBalance(month, allowances, monthTxs)
  const savings = savingsTotal(closings)
  const unseen = unseenClosings(meta, closings, month)
  const backup = backupStatus(meta.lastBackupAt)
  const catById = new Map(cats.map((c) => [c.id, c]))

  return (
    <main className="screen home">
      {unseen.length > 0 && (
        <section className="card summary-card" aria-label="지난달 정산">
          {unseen.map((c) => (
            <p key={c.monthKey}>
              <b>{formatMonth(c.monthKey)} 정산</b> ·{' '}
              {c.remainder >= 0
                ? `남은 돈 ${formatWon(c.remainder)}을 저축에 더했어요`
                : `${formatWon(-c.remainder)} 초과해서 저축에서 뺐어요`}
            </p>
          ))}
          <button type="button" className="button small" onClick={() => void setMeta(db, { lastSeenMonth: month })}>
            확인
          </button>
        </section>
      )}

      <section className={`card balance-card ${b.balance < 0 ? 'over' : ''}`}>
        <div className="balance-top">
          <div>
            <p className="label">{Number(month.slice(5))}월 남은 용돈</p>
            <p className="balance" data-testid="balance">
              {b.balance < 0 ? `초과 ${formatWon(-b.balance)}` : formatWon(b.balance)}
            </p>
          </div>
          <CharacterSlot slot={b.balance < 0 ? 'over' : 'home'} size={80} />
        </div>
        <p className="breakdown">
          용돈 {formatWon(b.allowance)} · 수입 {formatWon(b.income, { sign: true })} · 지출 {formatWon(-b.expense)}
        </p>
      </section>

      <section className="card savings-card">
        <p className="label">모은 저축</p>
        <p className={`savings ${savings < 0 ? 'negative' : ''}`} data-testid="savings">
          {savings < 0 ? `저축 ${formatWon(savings)}` : formatWon(savings)}
        </p>
      </section>

      <WalkingUsagi />

      <button type="button" className={`backup-line ${backup.warn ? 'warn' : ''}`} onClick={() => setTab('settings')}>
        {backup.warn ? '⚠️ ' : '💾 '}
        {backup.text}
        {backup.warn ? ' · 백업하기 ›' : ''}
      </button>

      <section className="card">
        <h2>최근 내역</h2>
        {recent.length === 0 ? (
          <p className="empty-text">아직 기록이 없어요. 아래 + 버튼으로 기록해요.</p>
        ) : (
          <div className="tx-list">
            {recent.map((t) => (
              <TxRow key={t.id} tx={t} category={catById.get(t.categoryId)} onClick={() => openInput(t)} />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
