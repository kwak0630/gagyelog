import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ChoiceGroupProps<T extends string> {
  legend: string
  /** content가 있으면 글자 대신 보여주고 label은 스크린 리더가 읽는다. */
  options: readonly { value: T; label: string; content?: ReactNode }[]
  value: T
  onChange: (value: T) => void
}

/** 여러 개 중 하나 고르기. 줄이 넘치면 다음 줄로 이어진다. */
export function ChoiceGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
}: ChoiceGroupProps<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-label text-ink-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'relative flex min-h-tap min-w-tap cursor-pointer items-center justify-center rounded-md bg-surface-muted px-3 text-label has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
              option.value === value && 'bg-primary text-primary-ink',
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              aria-label={option.content ? option.label : undefined}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.content ?? option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
