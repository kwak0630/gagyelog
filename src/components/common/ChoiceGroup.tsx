import { useCallback, useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ChoiceGroupProps<T extends string> {
  legend: string
  /** content가 있으면 글자 대신 보여주고 label은 스크린 리더가 읽는다. */
  options: readonly { value: T; label: string; content?: ReactNode }[]
  value: T
  onChange: (value: T) => void
  /** 한 줄에 두고 옆으로 밀어 본다. 고른 것이 보이도록 처음에 그 자리로 옮긴다. */
  scroll?: boolean
  /** swatch: 색 동그라미만 보여준다. 고른 표시는 content가 group-has-checked로 그린다. */
  variant?: 'chip' | 'swatch'
}

/** 여러 개 중 하나 고르기 */
export function ChoiceGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
  scroll = false,
  variant = 'chip',
}: ChoiceGroupProps<T>) {
  const name = useId()
  // 처음 그릴 때만 옮긴다. 누를 때마다 옮기면 손가락 아래에서 칩이 움직인다.
  const showChecked = useCallback(
    (list: HTMLDivElement | null) => {
      if (!list || !scroll) return
      const checked = list.querySelector<HTMLElement>('label:has(:checked)')
      if (checked) {
        list.scrollLeft =
          checked.offsetLeft - (list.clientWidth - checked.offsetWidth) / 2
      }
    },
    [scroll],
  )

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-label text-ink-muted">{legend}</legend>
      <div
        ref={showChecked}
        className={cn(
          'flex gap-2',
          scroll
            ? // 시트 가장자리까지 밀리도록 바깥 여백만큼 넓히고, 포커스 링이 잘리지 않게 위아래를 띄운다.
              '-mx-4 overflow-x-auto overscroll-x-contain px-4 py-1 [scrollbar-width:none]'
            : 'flex-wrap',
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'relative flex min-h-control min-w-control shrink-0 cursor-pointer items-center justify-center has-focus-visible:focus-ring',
              variant === 'chip'
                ? 'gap-1.5 rounded-button bg-surface-muted px-3 text-[0.8125rem] whitespace-nowrap'
                : 'group rounded-full',
              variant === 'chip' &&
                option.value === value &&
                'bg-primary text-primary-ink',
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
