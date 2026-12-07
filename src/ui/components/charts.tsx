import { formatWon } from '../../domain/money'
import type { CategoryShare } from '../../domain/stats'

export const PALETTE = [
  '#f7a8b8',
  '#ffd166',
  '#9bd3ae',
  '#9ec5fe',
  '#c9b6f2',
  '#ffb38a',
  '#8fd6d6',
  '#e6c9a8',
  '#d4d4d4',
]

export const colorAt = (i: number) => PALETTE[i % PALETTE.length]

export function DonutChart({ shares, total }: { shares: CategoryShare[]; total: number }) {
  const r = 60
  const c = 2 * Math.PI * r
  const offsets = shares.map((_, i) => shares.slice(0, i).reduce((sum, s) => sum + s.ratio * c, 0))
  return (
    <svg className="donut" viewBox="0 0 160 160" role="img" aria-label="카테고리별 지출 비율">
      <circle cx="80" cy="80" r={r} fill="none" stroke="#f3ede2" strokeWidth="24" />
      {shares.map((s, i) => {
        const len = s.ratio * c
        return (
          <circle
            key={s.categoryId}
            cx="80"
            cy="80"
            r={r}
            fill="none"
            stroke={colorAt(i)}
            strokeWidth="24"
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-offsets[i]}
            transform="rotate(-90 80 80)"
          />
        )
      })}
      <text x="80" y="76" textAnchor="middle" className="donut-caption">
        지출
      </text>
      <text x="80" y="96" textAnchor="middle" className="donut-total">
        {formatWon(total)}
      </text>
    </svg>
  )
}

const shortWon = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000) / 10}만` : n.toLocaleString('ko-KR'))

export function BarChart({ data, highlight }: { data: { month: string; expense: number }[]; highlight: string }) {
  const max = Math.max(1, ...data.map((d) => d.expense))
  const w = 300
  const h = 140
  const bw = w / data.length
  return (
    <svg className="bars" viewBox={`0 0 ${w} ${h + 36}`} role="img" aria-label="최근 6개월 지출">
      {data.map((d, i) => {
        const bh = Math.round((d.expense / max) * h * 0.8)
        const x = i * bw + bw * 0.2
        return (
          <g key={d.month}>
            <rect
              x={x}
              y={h - bh + 14}
              width={bw * 0.6}
              height={Math.max(bh, 2)}
              rx="6"
              fill={d.month === highlight ? '#f7a8b8' : '#ffe39a'}
            />
            <text x={x + bw * 0.3} y={h - bh + 8} textAnchor="middle" className="bar-value">
              {d.expense ? shortWon(d.expense) : ''}
            </text>
            <text x={x + bw * 0.3} y={h + 32} textAnchor="middle" className="bar-label">
              {Number(d.month.slice(5))}월
            </text>
          </g>
        )
      })}
    </svg>
  )
}
