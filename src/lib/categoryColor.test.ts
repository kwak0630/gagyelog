import { expect, it } from 'vitest'
import { toCategoryCss } from './categoryColor'

it('토큰 이름은 CSS 변수로, 직접 고른 색은 그대로 쓴다', () => {
  expect(toCategoryCss('cat-3')).toBe('var(--cat-3)')
  expect(toCategoryCss('#A3b5DA')).toBe('#A3b5DA')
  // 이상한 값이 CSS에 그대로 들어가지 않게 토큰으로 다룬다.
  expect(toCategoryCss('red;')).toBe('var(--red;)')
})
