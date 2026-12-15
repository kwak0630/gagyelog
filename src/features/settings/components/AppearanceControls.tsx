import { useId, type ReactNode } from 'react'
import {
  FONT_SCALES,
  POINT_COLORS,
  THEME_MODES,
  type FontScale,
  type PointColor,
  type ThemeMode,
} from '@/domain/model'
import { useSettingsStore } from '@/stores/settingsStore'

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
/** 보기의 "가" 크기. 실제 배율(75~125%)과 같은 비율이다. */
const SCALE_SAMPLE: Record<FontScale, string> = {
  xs: '0.75rem',
  s: '0.875rem',
  m: '1rem',
  l: '1.125rem',
  xl: '1.25rem',
}

export function AppearanceControls() {
  const appearance = useSettingsStore((state) => state.appearance)
  const update = useSettingsStore((state) => state.updateAppearance)

  return (
    <div className="space-y-6">
      <Group legend="테마">
        {(name) => (
          <div className="grid grid-cols-3 gap-3">
            {THEME_MODES.map((theme) => (
              <label key={theme} className="group cursor-pointer text-center">
                <input
                  type="radio"
                  className="peer sr-only"
                  name={name}
                  checked={appearance.theme === theme}
                  onChange={() => update({ theme })}
                />
                <ThemePreview theme={theme} />
                <span className="mt-2 block text-label text-ink-muted group-has-checked:font-semibold group-has-checked:text-ink">
                  {THEME_LABELS[theme]}
                </span>
              </label>
            ))}
          </div>
        )}
      </Group>

      <Group legend="포인트 색">
        {(name) => (
          <div className="grid grid-cols-4 justify-items-center gap-y-2">
            {POINT_COLORS.map((pointColor) => (
              <label
                key={pointColor}
                className="group grid size-12 cursor-pointer place-items-center rounded-full has-focus-visible:focus-ring"
              >
                {/* 이름은 스크린 리더만 읽고 화면에는 색 동그라미만 보인다. */}
                <input
                  type="radio"
                  className="sr-only"
                  name={name}
                  aria-label={POINT_LABELS[pointColor]}
                  checked={appearance.pointColor === pointColor}
                  onChange={() => update({ pointColor })}
                />
                {/* 고른 색은 테두리를 진하게 해 색과 상관없이 알아볼 수 있게 한다. */}
                <span
                  aria-hidden
                  className="size-11 rounded-full border-2 border-line group-has-checked:border-3 group-has-checked:border-ink"
                  style={{ background: `var(--pt-${pointColor})` }}
                />
              </label>
            ))}
          </div>
        )}
      </Group>

      <Group legend="글자 크기">
        {(name) => (
          <>
            <div className="flex rounded-full bg-surface-muted p-1">
              {FONT_SCALES.map((fontScale) => (
                <label
                  key={fontScale}
                  className="flex min-h-tap flex-1 cursor-pointer items-center justify-center rounded-full font-semibold text-ink-muted has-checked:bg-surface has-checked:text-ink has-checked:shadow-sm has-focus-visible:focus-ring motion-safe:transition-colors"
                >
                  <input
                    type="radio"
                    className="sr-only"
                    name={name}
                    aria-label={SCALE_LABELS[fontScale]}
                    checked={appearance.fontScale === fontScale}
                    onChange={() => update({ fontScale })}
                  />
                  <span
                    aria-hidden
                    style={{ fontSize: SCALE_SAMPLE[fontScale] }}
                  >
                    가
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-center text-label text-ink-muted">
              {SCALE_LABELS[appearance.fontScale]}
            </p>
          </>
        )}
      </Group>
    </div>
  )
}

interface GroupProps {
  legend: string
  /** 같은 묶음의 라디오가 함께 쓸 name을 받는다. */
  children: (name: string) => ReactNode
}

function Group({ legend, children }: GroupProps) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-label text-ink-muted">{legend}</legend>
      {children(name)}
    </fieldset>
  )
}

/** 작은 화면 그림. 시스템은 라이트와 다크를 반씩 보여준다. */
function ThemePreview({ theme }: { theme: ThemeMode }) {
  return (
    <span
      aria-hidden
      className="relative block aspect-4/3 overflow-hidden rounded-lg border-2 border-line group-has-checked:border-3 group-has-checked:border-ink group-has-focus-visible:focus-ring"
    >
      {theme === 'system' ? (
        <>
          <MiniScreen tone="light" />
          <span className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
            <MiniScreen tone="dark" />
          </span>
        </>
      ) : (
        <MiniScreen tone={theme} />
      )}
    </span>
  )
}

function MiniScreen({ tone }: { tone: 'light' | 'dark' }) {
  return (
    <span
      className="flex size-full flex-col gap-1.5 p-2"
      style={{ background: `var(--preview-${tone}-bg)` }}
    >
      <span className="h-1/3 rounded-sm bg-primary" />
      <span
        className="flex-1 rounded-sm"
        style={{ background: `var(--preview-${tone}-surface)` }}
      />
    </span>
  )
}
