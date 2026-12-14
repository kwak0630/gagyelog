import { expect, it } from 'vitest'
import {
  evaluateExpression,
  formatExpression,
  pressKey,
  type CalculatorKey,
} from './calculator'

const press = (keys: CalculatorKey[], digits = 0) =>
  keys.reduce((expression, key) => pressKey(expression, key, digits), '')

it.each<[CalculatorKey[], string]>([
  [['0', '0', '5'], '5'],
  [['1', '00', '00'], '10000'],
  [['00'], '0'],
  // 첫 글자 연산자는 무시하고, 연달아 누르면 마지막 것으로 바꾼다
  [['+', '7', '+', '*', '3'], '7*3'],
  [['1', '2', 'backspace', '3'], '13'],
  // 원화는 소수점을 받지 않는다
  [['1', '.', '5'], '15'],
])('%s를 누르면 %s', (keys, expected) => {
  expect(press(keys)).toBe(expected)
})

it('외화는 통화의 소수 자릿수까지만 받는다', () => {
  expect(press(['.', '5', '.', '2', '9'], 2)).toBe('0.52')
})

it('한 숫자는 10자리까지만 받는다', () => {
  expect(press(Array<CalculatorKey>(12).fill('9'))).toBe('9999999999')
})

it.each([
  ['12000+3500*2', 0, 19_000],
  ['10000-2500/5', 0, 9_500],
  ['10000/3*3', 0, 10_000],
  ['10/4', 0, 3],
  ['1000-3000', 0, -2_000],
  ['5000+', 0, 5_000],
  ['0.1+0.2', 2, 30],
  ['13.', 2, 1_300],
  ['', 0, undefined],
  ['5/0', 0, undefined],
  ['9999999999*9999999999', 0, undefined],
])('%s (소수 %s자리) = %s', (expression, digits, expected) => {
  expect(evaluateExpression(expression, digits)).toBe(expected)
})

it('식을 읽기 쉽게 보여준다', () => {
  expect(formatExpression('12000+3500*2-')).toBe('12,000 + 3,500 × 2 −')
  expect(formatExpression('1234.5')).toBe('1,234.5')
})
