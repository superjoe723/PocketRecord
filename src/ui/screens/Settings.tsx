import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import { allowanceFor } from '../../domain/balance'
import { formatWon } from '../../domain/money'
import { monthKeyOf, nextMonth } from '../../domain/month'
import { CharacterSlot } from '../components/CharacterSlot'
import { AllowanceSheet } from './AllowanceSheet'
import { BackupPanel } from './BackupPanel'
import { CategoryManager } from './CategoryManager'
import { NotificationPanel } from './NotificationPanel'

export function Settings() {
  const { today } = useApp()
  const [view, setView] = useState<'main' | 'categories'>('main')
  const [editAllowance, setEditAllowance] = useState(false)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const allowances = useLiveQuery(() => db.allowances.toArray(), [], [])
  const month = monthKeyOf(today)
  const thisAmount = allowanceFor(month, allowances)
  const nextAmount = allowanceFor(nextMonth(month), allowances)

  useEffect(() => {
    navigator.storage
      ?.persisted?.()
      .then(setPersisted)
      .catch(() => setPersisted(null))
  }, [])

  if (view === 'categories') return <CategoryManager onBack={() => setView('main')} />

  return (
    <main className="screen settings">
      <div className="settings-head">
        <h1>설정</h1>
        <CharacterSlot slot="settings" size={64} />
      </div>

      <section className="card">
        <h2>월 용돈</h2>
        <div className="kv">
          <span>이번 달</span>
          <b data-testid="allowance-this">{formatWon(thisAmount)}</b>
        </div>
        {nextAmount !== thisAmount && (
          <div className="kv">
            <span>다음 달부터</span>
            <b>{formatWon(nextAmount)}</b>
          </div>
        )}
        <button type="button" className="button secondary" onClick={() => setEditAllowance(true)}>
          용돈 바꾸기
        </button>
      </section>

      <section className="card">
        <button type="button" className="menu-row" onClick={() => setView('categories')}>
          <span>카테고리 관리</span>
          <span aria-hidden>›</span>
        </button>
      </section>

      <BackupPanel />

      <NotificationPanel />

      <section className="card about">
        <h2>앱 정보</h2>
        <div className="kv">
          <span>버전</span>
          <span>{__APP_VERSION__}</span>
        </div>
        <div className="kv">
          <span>저장소 보호</span>
          <span>{persisted === null ? '확인 불가' : persisted ? '켜짐' : '꺼짐'}</span>
        </div>
        <p className="hint">모든 기록은 이 아이폰 안에만 저장되고 어디로도 전송되지 않아요.</p>
      </section>

      {editAllowance && <AllowanceSheet initial={nextAmount} onClose={() => setEditAllowance(false)} />}
    </main>
  )
}
