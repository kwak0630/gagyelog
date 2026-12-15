import { addDays, addMonths, startOfMonth } from 'date-fns'
import { calculateBalances } from './balance'
import { sumExpense } from './budget'
import { toDate, toDateString } from './date'
import { getInstallmentBilling, isInstallment } from './installment'
import type { Account, DateString, Transaction } from './model'
import { clampDayOfMonth, type DateRange } from './period'

export interface CardBilling {
  /** 오늘이거나 앞으로 올 가장 가까운 결제일 */
  paymentDate: DateString
  /** 그날 결제되는 사용 기간 */
  usage: DateRange
}

/** 결제일 전에 마지막으로 마감한 기간을 그 결제일에 낸다고 본다. */
export function getCardBilling(
  { settlementDay, paymentDay }: Pick<Account, 'settlementDay' | 'paymentDay'>,
  today: DateString,
): CardBilling | undefined {
  if (!settlementDay || !paymentDay) return undefined
  const thisMonth = startOfMonth(toDate(today))
  const getDay = (offset: number, day: number) =>
    toDateString(clampDayOfMonth(addMonths(thisMonth, offset), day))

  const paymentOffset = getDay(0, paymentDay) >= today ? 0 : 1
  const paymentDate = getDay(paymentOffset, paymentDay)
  const closingOffset =
    getDay(paymentOffset, settlementDay) < paymentDate
      ? paymentOffset
      : paymentOffset - 1
  return {
    paymentDate,
    usage: {
      start: toDateString(
        addDays(toDate(getDay(closingOffset - 1, settlementDay)), 1),
      ),
      end: getDay(closingOffset, settlementDay),
    },
  }
}

export interface CardDue {
  amount: number
  /** amount 중 이번 사용 기간 전부터 남아 있던 돈 */
  carriedOver: number
  /** 할부라서 다음 결제들로 미뤄진 돈(빚에는 있지만 이번에 내지 않는다) */
  deferred: number
}

/**
 * 다가오는 결제일에 낼 돈. 아직 마감 전이면 오늘까지 쓴 돈이다.
 * 마감일의 남은 빚에서 그 뒤에 갚은 돈을 뺀다. 그래서 전에 못 낸 돈도 들어간다.
 * 할부는 이번 회차만 넣고 남은 회차는 deferred로 뺀다.
 */
export function calculateCardDue(
  account: Account,
  transactions: readonly Transaction[],
  { usage }: CardBilling,
  today: DateString,
): CardDue {
  const asOf = usage.end < today ? usage.end : today
  const balance =
    calculateBalances([account], transactions, asOf).get(account.id) ?? 0
  const paid = transactions
    .filter(
      (t) =>
        t.kind === 'transfer' &&
        t.toAccountId === account.id &&
        !t.deletedAt &&
        t.date > asOf &&
        t.date <= today &&
        t.date >= account.initialDate,
    )
    .reduce((sum, { amount }) => sum + amount, 0)
  // 할부: 이번 청구에 드는 회차와 뒤로 미뤄진 돈
  let deferred = 0
  let installmentBill = 0
  const settlementDay = account.settlementDay
  for (const t of transactions) {
    if (
      t.accountId !== account.id ||
      t.deletedAt ||
      t.date > asOf ||
      !settlementDay ||
      !isInstallment(t)
    )
      continue
    const billing = getInstallmentBilling(t, settlementDay, usage.end)
    deferred += billing.deferred
    installmentBill += billing.thisBill
  }
  // 0에서 빼서 -0이 되지 않게 한다.
  const amount = Math.max(0, 0 - balance - paid - deferred)
  const used =
    sumExpense(
      transactions.filter(
        (t) =>
          t.accountId === account.id &&
          usage.start <= t.date &&
          t.date <= asOf &&
          !isInstallment(t),
      ),
    ) + installmentBill
  return {
    amount,
    carriedOver: Math.max(0, amount - Math.max(0, used)),
    deferred,
  }
}
