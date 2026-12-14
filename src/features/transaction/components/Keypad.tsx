import { Delete } from 'lucide-react'
import type { CalculatorKey } from '@/domain/calculator'
import { cn } from '@/lib/utils'

const KEYS: CalculatorKey[] = [
  '7',
  '8',
  '9',
  '/',
  '4',
  '5',
  '6',
  '*',
  '1',
  '2',
  '3',
  '-',
  '00',
  '0',
  'backspace',
  '+',
]
const SPECIAL_KEYS: Partial<
  Record<CalculatorKey, { text: string; label: string }>
> = {
  '/': { text: '÷', label: '나누기' },
  '*': { text: '×', label: '곱하기' },
  '-': { text: '−', label: '빼기' },
  '+': { text: '+', label: '더하기' },
}

export function Keypad({ onPress }: { onPress: (key: CalculatorKey) => void }) {
  return (
    <div
      role="group"
      aria-label="금액 키패드"
      className="grid grid-cols-4 gap-1.5"
    >
      {KEYS.map((key) => {
        const special = SPECIAL_KEYS[key]
        return (
          <button
            key={key}
            type="button"
            aria-label={key === 'backspace' ? '지우기' : special?.label}
            onClick={() => onPress(key)}
            className={cn(
              'grid min-h-tap-lg touch-manipulation place-items-center rounded-md text-title font-medium tabular-nums active:bg-surface-muted',
              special && 'bg-surface-muted active:brightness-95',
            )}
          >
            {key === 'backspace' ? (
              <Delete aria-hidden className="size-6" strokeWidth={1.8} />
            ) : (
              (special?.text ?? key)
            )}
          </button>
        )
      })}
    </div>
  )
}
