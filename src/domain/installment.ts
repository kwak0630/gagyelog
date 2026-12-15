import { addMonths, startOfMonth } from 'date-fns'
import { toDate } from './date'
import type { DateString, Transaction } from './model'
import { clampDayOfMonth } from './period'

/**
 * 할부: 가계부·예산에는 산 날에 전액을 지출로 잡고(장부는 쓴 날 기준),
 * 카드 결제 예정에는 매달 한 회씩 나눠 잡는다. 이자는 따로 계산하지 않는다.
 */

/** 할부로 산 지출인지(2개월 이상, 환불이 아닌 것) */
export function isInstallment(
  transaction: Transaction,
): transaction is Transaction & { installment: { months: number } } {
  return (
    transaction.kind === 'expense' &&
    transaction.amount > 0 &&
    (transaction.installment?.months ?? 0) >= 2
  )
}

/** 회차별 금액. 원 단위로 똑같이 나누고 남는 돈은 첫 회에 더한다(카드사 관례). */
export function splitInstallment(amount: number, months: number): number[] {
  const base = Math.floor(amount / months)
  return Array.from({ length: months }, (_, index) =>
    index === 0 ? amount - base * (months - 1) : base,
  )
}

/** 그 날 쓴 돈이 마감되는 달(연×12+월). 마감일이 지나면 다음 달에 마감된다. */
function closingMonth(date: DateString, settlementDay: number): number {
  const day = toDate(date)
  const month = startOfMonth(day)
  const closing = clampDayOfMonth(month, settlementDay)
  const target = day <= closing ? month : addMonths(month, 1)
  return target.getFullYear() * 12 + target.getMonth()
}

/** usageEnd에 마감하는 청구까지 몇 회가 청구됐는지(0~months) */
export function countBilled(
  transaction: Transaction & { installment: { months: number } },
  settlementDay: number,
  usageEnd: DateString,
): number {
  const elapsed =
    closingMonth(usageEnd, settlementDay) -
    closingMonth(transaction.date, settlementDay)
  return Math.min(transaction.installment.months, Math.max(0, elapsed + 1))
}

export interface InstallmentBilling {
  /** usageEnd에 마감하는 청구에 들어가는 회차 금액(없으면 0) */
  thisBill: number
  /** 그 뒤 청구로 미뤄진 돈 */
  deferred: number
}

export function getInstallmentBilling(
  transaction: Transaction & { installment: { months: number } },
  settlementDay: number,
  usageEnd: DateString,
): InstallmentBilling {
  const parts = splitInstallment(
    transaction.amount,
    transaction.installment.months,
  )
  const billed = countBilled(transaction, settlementDay, usageEnd)
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
  return {
    thisBill: billed > 0 ? (parts[billed - 1] ?? 0) : 0,
    deferred: sum(parts.slice(billed)),
  }
}

export interface InstallmentStatus {
  transaction: Transaction
  months: number
  /** 다가오는 결제까지 청구된 회차 수 */
  billed: number
  /** 그 뒤로 남은 돈 */
  remaining: number
  /** 한 달 금액(첫 회 제외) */
  monthly: number
}

/** 이 카드에서 아직 다 내지 않은 할부. 늦게 산 것부터 */
export function listInstallments(
  accountId: string,
  transactions: readonly Transaction[],
  settlementDay: number,
  usageEnd: DateString,
): InstallmentStatus[] {
  return transactions
    .filter(
      (t): t is Transaction & { installment: { months: number } } =>
        t.accountId === accountId &&
        !t.deletedAt &&
        t.date <= usageEnd &&
        isInstallment(t),
    )
    .map((transaction) => {
      const { months } = transaction.installment
      const billed = countBilled(transaction, settlementDay, usageEnd)
      return {
        transaction,
        months,
        billed,
        remaining: getInstallmentBilling(transaction, settlementDay, usageEnd)
          .deferred,
        monthly: Math.floor(transaction.amount / months),
      }
    })
    .filter(({ remaining }) => remaining > 0)
    .sort((a, b) => b.transaction.date.localeCompare(a.transaction.date))
}
