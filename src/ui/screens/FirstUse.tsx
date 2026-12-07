import { useState } from 'react'
import { setupFirstUse } from '../../data/repo'
import { db } from '../../data/db'
import { formatWon } from '../../domain/money'
import { formatMonth, monthKeyOf, todayKst } from '../../domain/month'
import { CharacterSlot } from '../components/CharacterSlot'
import { Numpad } from '../components/Numpad'

export function FirstUse({ today }: { today: string }) {
  const [amount, setAmount] = useState(0)
  const [error, setError] = useState('')
  const start = async () => {
    try {
      await setupFirstUse(db, amount, todayKst())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <main className="screen first-use">
      <CharacterSlot slot="first" size={96} />
      <h1>반가워요!</h1>
      <p>{formatMonth(monthKeyOf(today))} 용돈은 얼마예요?</p>
      <div className="amount-display" data-testid="amount-display">
        {formatWon(amount)}
      </div>
      <Numpad value={amount} onChange={setAmount} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="button primary" disabled={amount === 0} onClick={() => void start()}>
        시작하기
      </button>
      <p className="hint">용돈은 나중에 설정에서 바꿀 수 있어요.</p>
    </main>
  )
}
