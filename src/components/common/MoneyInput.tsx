import { useState } from 'react'
import { formatMoney } from '@/domain/money'
import { cn } from '@/lib/utils'

interface MoneyInputProps {
  id?: string
  /** 원화 정수. 비어 있으면 0 */
  value: number
  onChange: (value: number) => void
  className?: string
}

/** 적는 동안에는 숫자만, 다 적으면 쉼표를 넣어 보여준다. 커서가 튀지 않게 하기 위해서다. */
export function MoneyInput({
  id,
  value,
  onChange,
  className,
}: MoneyInputProps) {
  const [isFocused, setFocused] = useState(false)
  const text = value === 0 ? '' : isFocused ? String(value) : formatMoney(value)
  return (
    <span
      className={cn(
        'flex min-h-tap items-center gap-1 rounded-md bg-surface-muted px-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
        className,
      )}
    >
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="done"
        placeholder="0"
        className="w-full min-w-0 bg-transparent text-right tabular-nums outline-none"
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) =>
          onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 11)))
        }
      />
      <span aria-hidden>원</span>
    </span>
  )
}
