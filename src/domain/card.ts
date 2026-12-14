import { addDays, addMonths, startOfMonth } from 'date-fns'
import { calculateBalances } from './balance'
import { sumExpense } from './budget'
import { toDate, toDateString } from './date'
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
}

/**
 * 다가오는 결제일에 낼 돈. 아직 마감 전이면 오늘까지 쓴 돈이다.
 * 마감일의 남은 빚에서 그 뒤에 갚은 돈을 뺀다. 그래서 전에 못 낸 돈도 들어간다.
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
  // 0에서 빼서 -0이 되지 않게 한다.
  const amount = Math.max(0, 0 - balance - paid)
  const used = sumExpense(
    transactions.filter(
      (t) =>
        t.accountId === account.id && usage.start <= t.date && t.date <= asOf,
    ),
  )
  return { amount, carriedOver: Math.max(0, amount - Math.max(0, used)) }
}
