/** 사용자가 직접 고른 색은 '#rrggbb'로, 기본 색은 'cat-1' 같은 토큰 이름으로 저장한다. */
export const CUSTOM_COLOR_PATTERN = /^#[0-9a-f]{6}$/i

/** 저장된 분류 색을 CSS 값으로 바꾼다. 토큰은 라이트·다크에 맞춰 바뀌고, 직접 고른 색은 그대로다. */
export function toCategoryCss(color: string): string {
  return CUSTOM_COLOR_PATTERN.test(color) ? color : `var(--${color})`
}
