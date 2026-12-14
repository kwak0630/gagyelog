import { useId } from 'react'
import { cn } from '@/lib/utils'

interface SegmentedControlProps<T extends string> {
  /** 화면에는 보이지 않고 스크린 리더가 읽는 이름 */
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

// 라디오를 그대로 써서 방향키 이동과 그룹 읽기를 브라우저에 맡긴다.
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex rounded-md bg-surface-muted p-1"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'relative flex min-h-tap flex-1 cursor-pointer items-center justify-center rounded-sm px-2 text-label text-ink-muted has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
            option.value === value &&
              'bg-primary font-semibold text-primary-ink',
          )}
        >
          <input
            type="radio"
            className="sr-only"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  )
}
