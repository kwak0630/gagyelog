import type { TransactionKind } from './model'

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
