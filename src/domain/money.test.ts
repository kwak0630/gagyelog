import { expect, it } from 'vitest'
import {
  formatCompactMoney,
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

it.each([
  [9_999, '9,999'],
  [10_000, '1만'],
  [281_050, '28.1만'],
  [-54_850, '−5.5만'],
  [999_950, '100만'],
  [12_345_678, '1,235만'],
  [99_999_999, '1억'],
  [1_234_000_000, '12.3억'],
])('formatCompactMoney(%s) → %s', (amount, expected) => {
  expect(formatCompactMoney(amount)).toBe(expected)
})
