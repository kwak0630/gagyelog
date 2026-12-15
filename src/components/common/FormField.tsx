import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface FieldProps {
  label: string
  className?: string
  /** 입력 요소 하나 */
  children: ReactNode
}

/** 이름표가 왼쪽에 있는 한 줄짜리 입력 칸. 입력 요소에는 field-input을 준다. */
export function Field({ label, className, children }: FieldProps) {
  return (
    <label className={cn('flex min-w-0 flex-1 items-center gap-3', className)}>
      <span className="w-20 shrink-0 text-label text-ink-muted">{label}</span>
      {children}
    </label>
  )
}

interface CheckFieldProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function CheckField({ label, checked, onChange }: CheckFieldProps) {
  return (
    <label className="flex min-h-tap items-center gap-3 text-label">
      <input
        type="checkbox"
        className="size-5 shrink-0 accent-primary-text"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  )
}
