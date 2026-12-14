import { expect, it } from 'vitest'
import { formatMoney, formatTransactionAmount } from './money'

it.each([
  [0, '0'],
  [-0, '0'],
  [1234560, '1,234,560'],
  [-5000, '−5,000'],
])('formatMoney(%s) → %s', (amount, expected) => {
  expect(formatMoney(amount)).toBe(expected)
})

it.each([
  ['expense', 13490, '−13,490'],
  ['expense', -13490, '+13,490'],
  ['expense', 0, '0'],
  ['income', 2500000, '+2,500,000'],
  ['transfer', 300000, '300,000'],
  ['adjust', -1200, '−1,200'],
  ['adjust', 1200, '+1,200'],
] as const)('%s %s원 → %s', (kind, amount, expected) => {
  expect(formatTransactionAmount(kind, amount)).toBe(expected)
})
