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
// 선택 표시는 칸마다 칠하지 않고 한 장의 면을 옮겨서, 고를 때 쓱 미끄러져 간다.
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId()
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative flex rounded-full bg-surface-muted py-0.5"
    >
      {/* 칸 너비가 모두 같아(flex-1) 칸 하나 크기로 만들고 순서만큼 옮긴다. */}
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0 rounded-full bg-primary motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
        style={{
          width: `${100 / options.length}%`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            // 보이는 높이는 낮추고(탭 높이 − 8px), 누르는 영역은 위아래로 넓혀 탭 높이를 지킨다.
            "relative flex min-h-[calc(var(--tap)-8px)] flex-1 cursor-pointer items-center justify-center rounded-full px-4 text-button before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] text-ink-muted has-focus-visible:focus-ring motion-safe:transition-colors motion-safe:duration-300",
            option.value === value && 'font-semibold text-primary-ink',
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
