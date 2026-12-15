import { Delete } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { PIN_LENGTH } from '../lib/lockConfig'

interface PinEntryProps {
  title: string
  /** 틀렸을 때 등 알려 줄 말 */
  message?: string
  disabled?: boolean
  onComplete: (pin: string) => void
}

const KEYS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '',
  '0',
  'delete',
] as const

/** 숫자 4자리를 받는 키패드. 다 누르면 onComplete를 부르고 비운다. */
export function PinEntry({
  title,
  message,
  disabled,
  onComplete,
}: PinEntryProps) {
  const [pin, setPin] = useState('')

  function press(key: (typeof KEYS)[number]) {
    if (key === 'delete') return setPin(pin.slice(0, -1))
    const next = pin + key
    if (next.length < PIN_LENGTH) return setPin(next)
    setPin('')
    onComplete(next)
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="space-y-2 text-center">
        <h2 className="text-title">{title}</h2>
        <p role="status" className="min-h-5 text-label text-expense">
          {message}
        </p>
      </div>
      <div
        role="img"
        aria-label={`${PIN_LENGTH}자리 중 ${pin.length}자리 입력`}
        className="flex gap-4"
      >
        {Array.from({ length: PIN_LENGTH }, (_, index) => (
          <span
            key={index}
            className={cn(
              'size-3.5 rounded-full border-2 border-ink',
              index < pin.length && 'bg-ink',
            )}
          />
        ))}
      </div>
      <div className="grid w-full max-w-72 grid-cols-3 gap-x-3 gap-y-4">
        {KEYS.map((key, index) =>
          key === '' ? (
            <span key={index} />
          ) : (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-label={key === 'delete' ? '지우기' : key}
              className={cn(
                'mx-auto grid size-18 place-items-center rounded-full text-title-lg font-medium disabled:opacity-40',
                key === 'delete' ? 'text-ink-muted' : 'bg-surface-muted',
              )}
              onClick={() => press(key)}
            >
              {key === 'delete' ? (
                <Delete aria-hidden className="size-6" />
              ) : (
                key
              )}
            </button>
          ),
        )}
      </div>
    </div>
  )
}
