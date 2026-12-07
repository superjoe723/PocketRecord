import { formatMonth, nextMonth, prevMonth } from '../../domain/month'

export function MonthPicker({
  month,
  min,
  max,
  onChange,
}: {
  month: string
  min: string
  max: string
  onChange: (m: string) => void
}) {
  return (
    <div className="month-picker">
      <button
        type="button"
        className="icon-button"
        aria-label="이전 달"
        disabled={month <= min}
        onClick={() => onChange(prevMonth(month))}
      >
        ◀
      </button>
      <span className="month-label">{formatMonth(month)}</span>
      <button
        type="button"
        className="icon-button"
        aria-label="다음 달"
        disabled={month >= max}
        onClick={() => onChange(nextMonth(month))}
      >
        ▶
      </button>
    </div>
  )
}
