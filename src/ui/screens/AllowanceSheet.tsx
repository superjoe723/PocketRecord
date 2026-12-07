import { useState } from 'react'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import { setAllowance, type AllowanceScope } from '../../data/repo'
import { formatWon } from '../../domain/money'
import { formatMonth, monthKeyOf, nextMonth, todayKst } from '../../domain/month'
import { Numpad } from '../components/Numpad'
import { Sheet } from '../components/Sheet'

export function AllowanceSheet({ initial, onClose }: { initial: number; onClose: () => void }) {
  const { today, notify } = useApp()
  const [amount, setAmount] = useState(initial)
  const [scope, setScope] = useState<AllowanceScope>('next') // Q3 default
  const [error, setError] = useState('')
  const month = monthKeyOf(today)
  const save = async () => {
    try {
      const from = await setAllowance(db, amount, scope, todayKst())
      onClose()
      notify(`${formatMonth(from)}부터 용돈 ${formatWon(amount)}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <Sheet title="월 용돈 바꾸기" onClose={onClose}>
      <div className="segmented" role="tablist" aria-label="적용 시점">
        <button type="button" role="tab" aria-selected={scope === 'this'} onClick={() => setScope('this')}>
          이번 달부터 ({Number(month.slice(5))}월)
        </button>
        <button type="button" role="tab" aria-selected={scope === 'next'} onClick={() => setScope('next')}>
          다음 달부터 ({Number(nextMonth(month).slice(5))}월)
        </button>
      </div>
      <div className="amount-display" data-testid="amount-display">
        {formatWon(amount)}
      </div>
      <Numpad value={amount} onChange={setAmount} />
      <p className="hint">이미 지난 달의 정산은 바뀌지 않아요.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="sheet-actions">
        <button type="button" className="button primary" disabled={amount === 0} onClick={() => void save()}>
          저장
        </button>
      </div>
    </Sheet>
  )
}
