import {
  FONT_SCALES,
  POINT_COLORS,
  THEME_MODES,
  type FontScale,
  type PointColor,
  type ThemeMode,
} from '@/domain/model'

export interface Appearance {
  theme: ThemeMode
  pointColor: PointColor
  fontScale: FontScale
}

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'system',
  pointColor: 'mustard',
  fontScale: 'm',
}

// IndexedDB는 비동기라 첫 페인트 전에 읽을 수 없어서 화면 설정만 localStorage에 둔다.
// index.html의 초기화 스크립트가 같은 키와 형식을 읽는다.
export const APPEARANCE_KEY = 'gagyelog:appearance'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function oneOf<T extends string>(
  values: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return values.find((item) => item === value) ?? fallback
}

export function parseAppearance(raw: string | null): Appearance {
  let saved: Partial<Record<keyof Appearance, unknown>> = {}
  try {
    saved = JSON.parse(raw ?? '{}') ?? {}
  } catch {
    // 값이 깨졌으면 기본 설정으로 시작한다.
  }
  return {
    theme: oneOf(THEME_MODES, saved.theme, DEFAULT_APPEARANCE.theme),
    pointColor: oneOf(
      POINT_COLORS,
      saved.pointColor,
      DEFAULT_APPEARANCE.pointColor,
    ),
    fontScale: oneOf(
      FONT_SCALES,
      saved.fontScale,
      DEFAULT_APPEARANCE.fontScale,
    ),
  }
}

export function loadAppearance(): Appearance {
  try {
    return parseAppearance(localStorage.getItem(APPEARANCE_KEY))
  } catch {
    // 저장소 접근이 막힌 환경
    return DEFAULT_APPEARANCE
  }
}

export function applyAppearance({ theme, pointColor, fontScale }: Appearance) {
  const root = document.documentElement
  const isDark =
    theme === 'dark' || (theme === 'system' && matchMedia(DARK_QUERY).matches)
  root.classList.toggle('dark', isDark)
  root.dataset.pt = pointColor
  root.dataset.size = fontScale

  // 아이폰은 홈 화면에 추가할 때의 아이콘을 쓴다.
  document
    .querySelector('link[rel="apple-touch-icon"]')
    ?.setAttribute('href', `/icons/apple-${pointColor}.png`)

  // 색값을 TS에 다시 적지 않도록 적용된 토큰을 읽는다.
  const color = getComputedStyle(root).getPropertyValue('--primary').trim()
  if (color) {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', color)
  }
}

export function saveAppearance(appearance: Appearance) {
  applyAppearance(appearance)
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance))
  } catch {
    // 저장하지 못해도 이번 화면에는 적용된 상태로 둔다.
  }
}

/** 저장된 설정을 적용하고, '시스템' 테마면 OS 설정 변경을 따라간다. */
export function initAppearance() {
  applyAppearance(loadAppearance())
  matchMedia(DARK_QUERY).addEventListener('change', () =>
    applyAppearance(loadAppearance()),
  )
}
