import { expect, it } from 'vitest'
import { convertToKrw, deriveRate } from './fx'

it.each([
  // CLAUDE.md 시안: USD 20.00 × 1,392.00 = 27,840원
  [2000, 'USD', '1392.00', 27_840],
  [1349, 'USD', '1392', 18_778],
  [1000, 'JPY', '9.205', 9_205],
  // 정확히 .5는 올린다. 부동소수로는 1.005 * 100이 100.49…가 된다.
  [10000, 'USD', '1.005', 101],
  [-1349, 'USD', '1392', -18_778],
  [0, 'EUR', '1600.1', 0],
])('%s %s × %s = %s원', (amount, currency, rate, expected) => {
  expect(convertToKrw(amount, currency, rate)).toBe(expected)
})

it.each(['', '0', '0.00', '-1', '1,392', '1e3', '.5'])(
  '잘못된 환율 "%s"은 오류를 낸다',
  (rate) => {
    expect(() => convertToKrw(100, 'USD', rate)).toThrow()
  },
)

it('역산한 환율로 다시 바꾸면 입력한 원화가 나온다', () => {
  expect(deriveRate(27_840, 2000, 'USD')).toBe('1392')
  expect(deriveRate(5, 1000, 'JPY')).toBe('0.005')
  for (const [krw, amount, currency] of [
    [18_900, 1349, 'USD'],
    [9_999, 1087, 'JPY'],
    [123_456_789, 8_765_432, 'EUR'],
  ] as const) {
    expect(
      convertToKrw(amount, currency, deriveRate(krw, amount, currency)),
    ).toBe(krw)
  }
})
