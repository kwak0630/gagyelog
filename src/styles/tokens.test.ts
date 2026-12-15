import { describe, expect, it } from 'vitest'
import { POINT_COLORS } from '@/domain/model'
import css from './tokens.css?raw'

function readTokens(selector: string) {
  const body = css.split(`\n${selector} {`)[1]?.split('\n}')[0] ?? ''
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map((m) => [
      m[1],
      m[2],
    ]),
  )
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe.each([
  { mode: 'light', tokens: readTokens(':root'), pointInk: '#ffffff' },
  { mode: 'dark', tokens: readTokens('.dark'), pointInk: '#0d0e12' },
])('$mode 대비 4.5:1', ({ tokens, pointInk }) => {
  it.each([
    'ink',
    'ink-muted',
    'primary-text',
    'expense',
    'income',
    'transfer',
    'warning',
    'success',
    // 머스터드는 글자로 쓸 때 primary-text를 따로 쓴다.
    ...POINT_COLORS.filter((name) => name !== 'mustard').map((n) => `pt-${n}`),
  ])('%s 글자는 모든 바탕에서 읽힌다', (name) => {
    for (const bg of ['bg', 'surface', 'surface-muted'])
      expect(contrast(tokens[name], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })

  it.each(POINT_COLORS)('%s 면 위의 글자가 읽힌다', (name) => {
    const ink = name === 'mustard' ? tokens['primary-ink'] : pointInk
    expect(contrast(ink, tokens[`pt-${name}`])).toBeGreaterThanOrEqual(4.5)
  })
})

it('토스트·색 동그라미 테두리는 라이트와 다크 값이 각자 블록에 있다', () => {
  const light = css.slice(css.indexOf(':root {'), css.indexOf('.dark {'))
  const dark = css.slice(css.indexOf('.dark {'))
  expect(light).toContain('--toast: #3a3d46;')
  expect(light).toContain('--swatch-border: #ffffff;')
  expect(light).toContain('--swatch-border-selected: #000000;')
  expect(light).not.toContain('--toast: var(--ink);')
  expect(dark).toContain('--toast: var(--ink);')
  expect(dark).toContain('--swatch-border-selected: var(--ink);')
})
