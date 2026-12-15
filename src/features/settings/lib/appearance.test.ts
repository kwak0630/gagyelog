import indexHtml from '../../../../index.html?raw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FONT_SCALES, POINT_COLORS, THEME_MODES } from '@/domain/model'
import {
  APPEARANCE_KEY,
  DEFAULT_APPEARANCE,
  applyAppearance,
  loadAppearance,
  parseAppearance,
  saveAppearance,
} from './appearance'

const root = document.documentElement

function mockSystemDark(matches: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches, addEventListener: vi.fn() }))
}

function rootState() {
  return {
    dark: root.classList.contains('dark'),
    pt: root.dataset.pt,
    size: root.dataset.size,
  }
}

function resetRoot() {
  root.className = ''
  delete root.dataset.pt
  delete root.dataset.size
}

beforeEach(() => {
  localStorage.clear()
  resetRoot()
  mockSystemDark(false)
})

describe('parseAppearance', () => {
  it.each([null, '깨진 값', 'null', '{"theme":"blue","pointColor":1}'])(
    '잘못된 값(%s)이면 기본 설정을 쓴다',
    (raw) => {
      expect(parseAppearance(raw)).toEqual(DEFAULT_APPEARANCE)
    },
  )
})

it('저장한 설정을 다시 읽는다', () => {
  const appearance = {
    theme: 'dark',
    pointColor: 'sage',
    fontScale: 'xl',
  } as const
  saveAppearance(appearance)
  expect(loadAppearance()).toEqual(appearance)
  expect(rootState()).toEqual({ dark: true, pt: 'sage', size: 'xl' })
})

it.each([true, false])('시스템 테마는 OS 설정(다크 %s)을 따른다', (dark) => {
  mockSystemDark(dark)
  applyAppearance(DEFAULT_APPEARANCE)
  expect(rootState().dark).toBe(dark)
})

describe('index.html 초기화 스크립트', () => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1] ?? ''
  const runScript = () => new Function(script)()

  it('저장된 설정이 없으면 기본 설정을 적용한다', () => {
    runScript()
    expect(rootState()).toEqual({ dark: false, pt: 'mustard', size: 'm' })
  })

  it.each([true, false])(
    'OS 다크 %s에서 모든 설정이 applyAppearance와 같은 결과를 낸다',
    (systemDark) => {
      mockSystemDark(systemDark)
      for (const theme of THEME_MODES)
        for (const pointColor of POINT_COLORS)
          for (const fontScale of FONT_SCALES) {
            const appearance = { theme, pointColor, fontScale }
            applyAppearance(appearance)
            const expected = rootState()
            resetRoot()
            localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance))
            runScript()
            expect(rootState()).toEqual(expected)
          }
    },
  )
})
