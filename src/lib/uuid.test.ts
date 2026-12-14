import { expect, it } from 'vitest'
import { uuidv7 } from './uuid'

it('버전 7 형식이고 앞부분에 시각을 담는다', () => {
  const now = Date.UTC(2026, 11, 14)
  const id = uuidv7(now)
  expect(id).toMatch(
    /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
  )
  expect(parseInt(id.replaceAll('-', '').slice(0, 12), 16)).toBe(now)
})

it('나중에 만든 id가 뒤에 정렬된다', () => {
  expect(uuidv7(1000) < uuidv7(1001)).toBe(true)
})
