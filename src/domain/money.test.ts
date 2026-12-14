import { expect, it } from 'vitest'
import {
  formatForeignMoney,
  formatMoney,
  formatTransactionAmount,
} from './money'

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

it.each([
  [1349, 'USD', 'USD 13.49'],
  [5, 'USD', 'USD 0.05'],
  [123456789, 'EUR', 'EUR 1,234,567.89'],
  [1000, 'JPY', 'JPY 1,000'],
  [-1349, 'USD', 'USD −13.49'],
])('formatForeignMoney(%s, %s) → %s', (amount, currency, expected) => {
  expect(formatForeignMoney(amount, currency)).toBe(expected)
})
