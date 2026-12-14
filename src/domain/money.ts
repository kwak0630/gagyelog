import { toDecimalString } from './fx'
import type { CurrencyCode, TransactionKind } from './model'

const formatter = new Intl.NumberFormat('ko-KR')
const MINUS = '−'

/** 정수 원화를 쉼표로 끊어 쓴다. 음수는 하이픈이 아닌 빼기 기호(−)를 붙인다. */
export function formatMoney(amount: number): string {
  return (amount < 0 ? MINUS : '') + formatter.format(Math.abs(amount))
}

/**
 * 거래 종류에 맞는 부호를 붙인다. 이체와 0원은 부호가 없다.
 * 금액이 음수인 지출(환불)은 +가 된다.
 */
export function formatTransactionAmount(
  kind: TransactionKind,
  amount: number,
): string {
  if (kind === 'transfer') return formatMoney(Math.abs(amount))
  const change = kind === 'expense' ? -amount : amount
  return (change > 0 ? '+' : '') + formatMoney(change)
}

/** 최소 단위 정수를 'USD 13.49'처럼 통화 코드와 함께 쓴다. */
export function formatForeignMoney(
  originalAmount: number,
  currency: CurrencyCode,
): string {
  const [integer, fraction] = toDecimalString(
    Math.abs(originalAmount),
    currency,
  ).split('.')
  const sign = originalAmount < 0 ? MINUS : ''
  return `${currency} ${sign}${formatMoney(Number(integer))}${fraction ? `.${fraction}` : ''}`
}

/**
 * 달력 칸처럼 좁은 곳에 쓰는 짧은 금액. 1만 원부터 '3.2만'으로 줄인다.
 * 칸에 들어가도록 100만 원부터는 만 아래를 반올림한다.
 */
export function formatCompactMoney(amount: number): string {
  const value = Math.abs(amount)
  const sign = amount < 0 ? MINUS : ''
  if (value < 10_000) return formatMoney(amount)
  // 소수 첫째 자리까지. 정수로 반올림한 뒤 나눈다.
  const inTenths = (unit: number) => Math.round(value / (unit / 10)) / 10
  if (inTenths(10_000) < 100) return `${sign}${inTenths(10_000)}만`
  const man = Math.round(value / 10_000)
  if (man < 10_000) return `${sign}${formatter.format(man)}만`
  return `${sign}${formatter.format(inTenths(100_000_000))}억`
}
