import { formatWon } from '../../domain/money'
import type { Category, Transaction } from '../../domain/types'

export function TxRow({ tx, category, onClick }: { tx: Transaction; category?: Category; onClick?: () => void }) {
  const sign = tx.kind === 'income' ? tx.amount : -tx.amount
  return (
    <button type="button" className="tx-row" onClick={onClick}>
      <span className="tx-icon" aria-hidden>
        {category?.icon ?? '❔'}
      </span>
      <span className="tx-main">
        <span className="tx-cat">
          {category?.name ?? '알 수 없음'}
          {category?.archived ? <span className="muted"> (숨김)</span> : null}
        </span>
        {tx.memo ? <span className="tx-memo">{tx.memo}</span> : null}
      </span>
      <span className={`tx-amount ${tx.kind}`}>{formatWon(sign, { sign: true })}</span>
    </button>
  )
}
