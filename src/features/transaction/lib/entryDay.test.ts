import { expect, it } from 'vitest'
import { formatTotals } from './entryDay'

it('수입과 지출 중 있는 것만 쓴다', () => {
  expect(formatTotals({ income: 35_000, expense: 500 })).toBe('+35,000 −500원')
  expect(formatTotals({ income: 0, expense: 0 })).toBeUndefined()
})
