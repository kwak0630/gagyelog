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

interface KeypadProps {
  /** 소수점이 있는 통화면 00 대신 소수점을 보여준다. */
  hasDecimal: boolean
  onPress: (key: CalculatorKey) => void
}

export function Keypad({ hasDecimal, onPress }: KeypadProps) {
  return (
    <div
      role="group"
      aria-label="금액 키패드"
      className="grid grid-cols-4 gap-1.5"
    >
      {KEYS.map((item) => {
        const key = item === '00' && hasDecimal ? '.' : item
        const special = SPECIAL_KEYS[key]
        return (
          <button
            key={key}
            type="button"
            aria-label={
              key === 'backspace'
                ? '지우기'
                : key === '.'
                  ? '소수점'
                  : special?.label
            }
            onClick={() => onPress(key)}
            className={cn(
              'grid min-h-tap-lg touch-manipulation place-items-center rounded-button text-title font-medium tabular-nums active:bg-surface-muted',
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
