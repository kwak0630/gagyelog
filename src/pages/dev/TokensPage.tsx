import { useState, type ReactNode } from 'react'
import {
  FONT_SCALES,
  POINT_COLORS,
  THEME_MODES,
  type FontScale,
  type PointColor,
  type ThemeMode,
} from '@/domain/model'
import {
  loadAppearance,
  saveAppearance,
  type Appearance,
} from '@/features/settings'
import { cn } from '@/lib/utils'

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

const SURFACES = [
  ['bg', 'bg-bg'],
  ['surface', 'bg-surface'],
  ['surface-muted', 'bg-surface-muted'],
  ['line', 'bg-line'],
  ['ink', 'bg-ink'],
  ['ink-muted', 'bg-ink-muted'],
  ['primary', 'bg-primary'],
  ['primary-ink', 'bg-primary-ink'],
  ['primary-text', 'bg-primary-text'],
  ['focus', 'bg-focus'],
] as const

const CATEGORIES = [
  ['식비', 'bg-cat-1'],
  ['교통', 'bg-cat-2'],
  ['생활', 'bg-cat-3'],
  ['문화', 'bg-cat-4'],
  ['쇼핑', 'bg-cat-5'],
  ['의료', 'bg-cat-6'],
  ['구독', 'bg-cat-7'],
  ['기타', 'bg-cat-8'],
] as const

const TYPE_STYLES = [
  ['amount-hero', 'font-num text-amount-hero tabular-nums', '1,234,560'],
  ['amount', 'text-amount tabular-nums', '−13,490원'],
  ['title-lg', 'text-title-lg', '12월 가계부'],
  ['title', 'text-title', '다가오는 결제'],
  ['body', 'text-body', '하루에 이만큼 쓰면 딱 맞아요'],
  ['label', 'text-label', '식비 · 교통'],
  ['caption', 'text-caption', '12월 14일 월요일'],
] as const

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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg bg-surface p-4">
      <h2 className="text-title">{title}</h2>
      {children}
    </section>
  )
}

function Swatch({ name, className }: { name: string; className: string }) {
  return (
    <li className="space-y-1 text-caption">
      <div className={cn('h-12 rounded-md border', className)} />
      {name}
    </li>
  )
}

export function TokensPage() {
  const [appearance, setAppearance] = useState(loadAppearance)

  function update(patch: Partial<Appearance>) {
    const next = { ...appearance, ...patch }
    saveAppearance(next)
    setAppearance(next)
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-title-lg">디자인 토큰</h1>

      <Section title="화면 설정">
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
      </Section>

      <section className="rounded-xl bg-primary p-5 text-primary-ink">
        <h2 className="text-label">이번 달 지출</h2>
        <p className="font-num text-amount-hero tabular-nums">
          1,234,560
          <span className="font-sans text-[0.55em] font-semibold">원</span>
        </p>
      </section>

      <Section title="색">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {SURFACES.map(([name, className]) => (
            <Swatch key={name} name={name} className={className} />
          ))}
        </ul>
        <ul className="text-amount tabular-nums">
          <li className="text-expense">−13,490원 지출</li>
          <li className="text-income">+2,500,000원 수입</li>
          <li className="text-transfer">300,000원 이체</li>
          <li className="text-warning">예산의 80%를 넘었어요</li>
          <li className="text-success">예산 안에서 쓰고 있어요</li>
          <li className="text-primary-text">포인트 글자</li>
        </ul>
      </Section>

      <Section title="분류 차트 색">
        <ul className="grid grid-cols-4 gap-3">
          {CATEGORIES.map(([name, className]) => (
            <Swatch key={name} name={name} className={className} />
          ))}
        </ul>
      </Section>

      <Section title="타이포그래피">
        <dl className="space-y-3">
          {TYPE_STYLES.map(([name, className, sample]) => (
            <div key={name}>
              <dt className="text-caption text-ink-muted">{name}</dt>
              <dd className={className}>{sample}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="라운드·그림자·터치 영역">
        <ul className="flex flex-wrap gap-4 text-caption">
          <li className="grid size-16 place-items-center rounded-sm bg-surface-muted">
            sm
          </li>
          <li className="grid size-16 place-items-center rounded-md bg-surface-muted">
            md
          </li>
          <li className="grid size-16 place-items-center rounded-lg bg-surface-muted">
            lg
          </li>
          <li className="grid size-16 place-items-center rounded-xl bg-surface-muted">
            xl
          </li>
          <li className="grid size-14 place-items-center rounded-full bg-primary text-primary-ink shadow-fab">
            fab
          </li>
          <li className="grid size-16 place-items-center rounded-t-xl bg-surface shadow-sheet">
            sheet
          </li>
          <li className="grid size-tap place-items-center bg-surface-muted">
            tap
          </li>
        </ul>
        <p className="text-caption text-ink-muted big-text:hidden">
          이 보조 문구는 큰글씨 모드에서 숨겨져요.
        </p>
      </Section>
    </main>
  )
}
