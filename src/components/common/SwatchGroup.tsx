import { useId } from 'react'

interface SwatchGroupProps<T extends string> {
  legend: string
  /** color는 CSS 색 값(var(--…) 가능). label은 화면에 보이지 않고 스크린 리더가 읽는다. */
  options: readonly { value: T; label: string; color: string }[]
  value: T
  onChange: (value: T) => void
}

/** 색 동그라미를 한 줄에 두고 하나 고르기. 고른 색은 테두리를 진하게 한다. */
export function SwatchGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
}: SwatchGroupProps<T>) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-label text-ink-muted">{legend}</legend>
      <div className="flex justify-between gap-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="group grid min-h-tap max-w-11 flex-1 cursor-pointer place-items-center rounded-full has-focus-visible:focus-ring"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              aria-label={option.label}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {/* 테두리 굵기·명암으로 알려서 색을 구분하기 어려워도 고른 것이 보인다. */}
            <span
              aria-hidden
              className="aspect-square w-full rounded-full border-2 border-swatch-border group-has-checked:border-swatch-border-selected"
              style={{ background: option.color }}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
