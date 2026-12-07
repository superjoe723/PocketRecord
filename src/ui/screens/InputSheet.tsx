import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import {
  addTransaction,
  deleteTransaction,
  restoreTransaction,
  sortCategories,
  updateTransaction,
} from '../../data/repo'
import { formatWon, MAX_AMOUNT } from '../../domain/money'
import { firstDayOf, todayKst } from '../../domain/month'
import type { Kind, Transaction } from '../../domain/types'
import { Numpad } from '../components/Numpad'
import { Sheet } from '../components/Sheet'

export function InputSheet({ tx, onClose }: { tx?: Transaction; onClose: () => void }) {
  const { today, meta, notify, setTab } = useApp()
  const [kind, setKind] = useState<Kind>(tx?.kind ?? 'expense')
  const [amount, setAmount] = useState(tx?.amount ?? 0)
  const [categoryId, setCategoryId] = useState<number | undefined>(tx?.categoryId)
  // "Today" is taken when the sheet opens (the app may have been resumed on a later day).
  const [date, setDate] = useState(() => tx?.date ?? todayKst())
  const [memo, setMemo] = useState(tx?.memo ?? '')
  const [showMore, setShowMore] = useState(() => !!tx && (tx.memo !== '' || tx.date !== todayKst()))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const cats = useLiveQuery(() => db.categories.where('kind').equals(kind).toArray(), [kind], [])
  const visible = sortCategories(cats.filter((c) => !c.archived || c.id === tx?.categoryId))

  const switchKind = (k: Kind) => {
    if (k === kind) return
    setKind(k)
    setCategoryId(undefined)
    setError('')
  }

  const save = async () => {
    if (!amount) return setError('금액을 입력해 주세요.')
    if (!categoryId) return setError('카테고리를 골라 주세요.')
    setSaving(true)
    const input = { kind, amount, categoryId, date, memo }
    try {
      if (tx?.id !== undefined) {
        const prev = await updateTransaction(db, tx.id, input, todayKst())
        onClose()
        notify('수정했어요', { undo: () => restoreTransaction(db, prev) })
      } else {
        await addTransaction(db, input, todayKst())
        onClose()
        setTab('home') // V4
        notify('저장했어요', { slot: 'saved' })
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setSaving(false)
    }
  }

  const remove = async () => {
    if (tx?.id === undefined) return
    const prev = await deleteTransaction(db, tx.id)
    onClose()
    notify('삭제했어요', { undo: () => restoreTransaction(db, prev) })
  }

  return (
    <Sheet title={tx ? '내역 수정' : '기록하기'} onClose={onClose}>
      <div className="segmented" role="tablist" aria-label="종류">
        <button type="button" role="tab" aria-selected={kind === 'expense'} onClick={() => switchKind('expense')}>
          지출
        </button>
        <button type="button" role="tab" aria-selected={kind === 'income'} onClick={() => switchKind('income')}>
          수입
        </button>
      </div>

      <div className={`amount-display ${kind}`} data-testid="amount-display">
        {formatWon(amount)}
      </div>

      <div className="chips" role="radiogroup" aria-label="카테고리">
        {visible.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={categoryId === c.id}
            className={`chip ${categoryId === c.id ? 'selected' : ''}`}
            onClick={() => {
              setCategoryId(c.id)
              setError('')
            }}
          >
            <span aria-hidden>{c.icon}</span> {c.name}
          </button>
        ))}
      </div>

      <button type="button" className="link-button" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}>
        {showMore ? '날짜·메모 접기 ▲' : '날짜·메모 ▼'}
      </button>
      {showMore && (
        <div className="more-fields">
          <label>
            날짜
            <input
              type="date"
              value={date}
              min={firstDayOf(meta.firstMonth!)}
              max={today}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label>
            메모
            <input
              type="text"
              value={memo}
              maxLength={100}
              placeholder="선택"
              onChange={(e) => setMemo(e.target.value)}
            />
          </label>
        </div>
      )}

      <Numpad
        value={amount}
        onChange={(v) => {
          setAmount(v)
          setError('')
        }}
      />
      <p className="hint">최대 {MAX_AMOUNT.toLocaleString('ko-KR')}원</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="sheet-actions">
        {tx && (
          <button type="button" className="button danger" onClick={() => void remove()}>
            삭제
          </button>
        )}
        <button type="button" className="button primary" disabled={saving} onClick={() => void save()}>
          저장
        </button>
      </div>
    </Sheet>
  )
}
