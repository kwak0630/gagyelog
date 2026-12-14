import { useState } from 'react'
import {
  FONT_SCALES,
  POINT_COLORS,
  THEME_MODES,
  type FontScale,
  type PointColor,
  type ThemeMode,
} from '@/domain/model'
import { cn } from '@/lib/utils'
import {
  loadAppearance,
  saveAppearance,
  type Appearance,
} from '../lib/appearance'

const THEME_LABELS: Record<ThemeMode, string> = {
  system: '시스템',
  light: '라이트',
  dark: '다크',
}
const POINT_LABELS: Record<PointColor, string> = {
  mustard: '머스터드',
  cobalt: '코발트',
  indigo: '인디고',
  teal: '틸',
  sage: '세이지',
  terracotta: '테라코타',
  coral: '코랄',
  charcoal: '차콜',
}
const SCALE_LABELS: Record<FontScale, string> = {
  xs: '아주 작게',
  s: '작게',
  m: '보통',
  l: '크게',
  xl: '큰글씨',
}

interface ChoiceProps<T extends string> {
  legend: string
  name: string
  labels: Record<T, string>
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}

function Choice<T extends string>({
  legend,
  name,
  labels,
  options,
  value,
  onChange,
}: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 text-label text-ink-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className={cn(
              'flex min-h-tap cursor-pointer items-center rounded-md bg-surface-muted px-3 text-label has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
              option === value && 'bg-primary text-primary-ink',
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            {labels[option]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function AppearanceControls() {
  const [appearance, setAppearance] = useState(loadAppearance)

  function update(patch: Partial<Appearance>) {
    const next = { ...appearance, ...patch }
    saveAppearance(next)
    setAppearance(next)
  }

  return (
    <div className="space-y-3">
      <Choice
        legend="테마"
        name="theme"
        labels={THEME_LABELS}
        options={THEME_MODES}
        value={appearance.theme}
        onChange={(theme) => update({ theme })}
      />
      <Choice
        legend="포인트 색"
        name="pointColor"
        labels={POINT_LABELS}
        options={POINT_COLORS}
        value={appearance.pointColor}
        onChange={(pointColor) => update({ pointColor })}
      />
      <Choice
        legend="글자 크기"
        name="fontScale"
        labels={SCALE_LABELS}
        options={FONT_SCALES}
        value={appearance.fontScale}
        onChange={(fontScale) => update({ fontScale })}
      />
    </div>
  )
}
