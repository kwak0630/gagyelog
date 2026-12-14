import { addDays } from 'date-fns'
import {
  calculateBudgetPace,
  findMonthlyBudget,
  sumExpense,
} from '@/domain/budget'
import { toDate, toDateString } from '@/domain/date'
import type {
  Account,
  Budget,
  Category,
  DateString,
  ForeignAmount,
  RecurringRule,
  Transaction,
  TransactionKind,
} from '@/domain/model'
import { formatForeignMoney } from '@/domain/money'
import type { Period } from '@/domain/period'
import { getScheduledTransactions } from '@/domain/recurring'

/** 달이 바뀌어도 곧 나갈 돈이 보이도록 예산 기간과 별개로 본다. */
const UPCOMING_DAYS = 30

export const getUpcomingEnd = (today: DateString): DateString =>
  toDateString(addDays(toDate(today), UPCOMING_DAYS))

export interface HomeData {
  accounts: Account[]
  categories: Category[]
  /** 기간 시작부터 기간 끝과 getUpcomingEnd 중 늦은 날까지 */
  transactions: Transaction[]
  rules: RecurringRule[]
  budgets: Budget[]
}

export interface HomeRow {
  id: string
  /** 눌러서 고칠 수 있는 실제 거래의 id */
  transactionId?: string
  date: DateString
  kind: TransactionKind
  title: string
  meta: string[]
  amount: number
  iconName?: string
  isEstimated: boolean
}

type RowSource = Pick<
  Partial<Transaction>,
  | 'kind'
  | 'content'
  | 'amount'
  | 'time'
  | 'accountId'
  | 'toAccountId'
  | 'categoryId'
> & { fx?: ForeignAmount }

const KIND_TITLES: Record<TransactionKind, string> = {
  expense: '지출',
  income: '수입',
  transfer: '이체',
  adjust: '잔액 보정',
}
const KIND_ICONS: Partial<Record<TransactionKind, string>> = {
  transfer: 'arrow-left-right',
  adjust: 'scale',
}

export function buildHomeSummary(
  data: HomeData,
  period: Period,
  today: DateString,
) {
  const accountNames = new Map(data.accounts.map((a) => [a.id, a.name]))
  const categories = new Map(data.categories.map((c) => [c.id, c]))

  function toRow(
    id: string,
    date: DateString,
    source: RowSource,
    isScheduled: boolean,
    transactionId?: string,
  ): HomeRow {
    const { kind = 'expense', amount = 0, fx, time } = source
    const category = categories.get(source.categoryId ?? '')
    const from = accountNames.get(source.accountId ?? '')
    const to = accountNames.get(source.toAccountId ?? '')
    return {
      id,
      transactionId: kind === 'adjust' ? undefined : transactionId,
      date,
      kind,
      title: source.content || category?.name || KIND_TITLES[kind],
      meta: [
        fx && formatForeignMoney(fx.originalAmount, fx.currency),
        category?.name,
        kind === 'transfer' && from && to ? `${from} → ${to}` : from,
        time,
      ].filter((text): text is string => Boolean(text)),
      amount,
      iconName: KIND_ICONS[kind] ?? category?.icon,
      isEstimated: Boolean(fx) && (isScheduled || fx?.status === 'estimated'),
    }
  }

  const transactions = data.transactions.filter((t) => !t.deletedAt)
  const isFuture = ({ date }: { date: DateString }) => date > today
  const isInPeriod = ({ date }: { date: DateString }) =>
    period.start <= date && date <= period.end

  const spent = sumExpense(
    transactions.filter((t) => isInPeriod(t) && !isFuture(t)),
  )

  // 앞으로 나갈 돈: 반복 규칙에서 계산한 것 + 미리 적어 둔 거래
  const horizon = [period.end, getUpcomingEnd(today)].sort()[1]
  const upcoming = [
    ...getScheduledTransactions(data.rules, today, horizon).map(
      ({ rule, date }) =>
        toRow(`${rule.id}:${date}`, date, rule.template, true),
    ),
    ...transactions
      .filter(isFuture)
      .map((t) => toRow(t.id, t.date, t, true, t.id)),
  ]
    .filter(({ kind }) => kind === 'expense' || kind === 'transfer')
    .sort((a, b) => a.date.localeCompare(b.date))
  const scheduled = upcoming
    .filter((row) => row.kind === 'expense' && isInPeriod(row))
    .reduce((sum, { amount }) => sum + amount, 0)

  const budget = findMonthlyBudget(data.budgets, period.month)
  const todayTransactions = transactions
    .filter(({ date }) => date === today)
    .sort(
      (a, b) =>
        (b.time ?? '').localeCompare(a.time ?? '') || b.createdAt - a.createdAt,
    )

  return {
    spent,
    scheduled,
    budget: budget?.amount,
    pace: calculateBudgetPace({
      budget: budget?.amount ?? 0,
      spent,
      scheduled,
      period,
      today,
    }),
    upcoming: upcoming.filter(({ date }) => date <= getUpcomingEnd(today)),
    today: {
      spent: sumExpense(todayTransactions),
      rows: todayTransactions.map((t) => toRow(t.id, t.date, t, false, t.id)),
    },
  }
}

export type HomeSummary = ReturnType<typeof buildHomeSummary>
