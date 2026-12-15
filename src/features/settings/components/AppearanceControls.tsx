import { ChoiceGroup } from '@/components/common/ChoiceGroup'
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

const toOptions = <T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
) => values.map((value) => ({ value, label: labels[value] }))

export function AppearanceControls() {
  const appearance = useSettingsStore((state) => state.appearance)
  const update = useSettingsStore((state) => state.updateAppearance)

  return (
    <div className="space-y-3">
      <ChoiceGroup
        legend="테마"
        options={toOptions(THEME_MODES, THEME_LABELS)}
        value={appearance.theme}
        onChange={(theme) => update({ theme })}
      />
      <ChoiceGroup
        legend="포인트 색"
        // 이름은 스크린 리더만 읽고 화면에는 색 동그라미만 보인다.
        options={POINT_COLORS.map((value) => ({
          value,
          label: POINT_LABELS[value],
          content: (
            <span
              aria-hidden
              // 고른 색은 동그라미 자체의 테두리를 진하게 한다. 색과 상관없이 보인다.
              className="size-8 rounded-full border-2 border-line group-has-checked:border-ink"
              style={{ background: `var(--pt-${value})` }}
            />
          ),
        }))}
        variant="swatch"
        value={appearance.pointColor}
        onChange={(pointColor) => update({ pointColor })}
      />
      <ChoiceGroup
        legend="글자 크기"
        options={toOptions(FONT_SCALES, SCALE_LABELS)}
        value={appearance.fontScale}
        onChange={(fontScale) => update({ fontScale })}
      />
    </div>
  )
}
