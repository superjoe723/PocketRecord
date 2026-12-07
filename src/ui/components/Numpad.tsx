import { popDigit, pushDigits } from '../../domain/money'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'] as const

export function Numpad({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="numpad">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          className="numpad-key"
          aria-label={k === 'back' ? '지우기' : k}
          onClick={() => onChange(k === 'back' ? popDigit(value) : pushDigits(value, k))}
        >
          {k === 'back' ? '⌫' : k}
        </button>
      ))}
    </div>
  )
}
