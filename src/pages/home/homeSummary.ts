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
  CurrencyCode,
  DateString,
  ForeignAmount,
  RecurringRule,
  Transaction,
  TransactionKind,
  TransactionTemplate,
} from '@/domain/model'
import { convertToKrw } from '@/domain/fx'
import { formatForeignMoney } from '@/domain/money'
import type { Period } from '@/domain/period'
import { getScheduledTransactions } from '@/domain/recurring'
import type { EntrySheetTarget } from '@/stores/uiStore'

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
  /** 통화별 가장 최근 환율. 예정 거래의 예상 원화에 쓴다. */
  latestRates: ReadonlyMap<CurrencyCode, string>
}

export interface HomeRow {
  id: string
  /** 누르면 고칠 대상 */
  target?: EntrySheetTarget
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
    target: EntrySheetTarget,
  ): HomeRow {
    const { kind = 'expense', amount = 0, fx, time } = source
    const category = categories.get(source.categoryId ?? '')
    const from = accountNames.get(source.accountId ?? '')
    const to = accountNames.get(source.toAccountId ?? '')
    return {
      id,
      target: kind === 'adjust' ? undefined : target,
      date,
      kind,
      title: source.content || category?.name || KIND_TITLES[kind],
      meta: [
        fx && formatForeignMoney(fx.originalAmount, fx.currency),
        category?.name,
        kind === 'transfer' && from && to ? `${from} → ${to}` : from,
        time,
        !isScheduled && fx?.needsCheck && '환율 확인 필요',
      ].filter((text): text is string => Boolean(text)),
      amount,
      iconName: KIND_ICONS[kind] ?? category?.icon,
      isEstimated: Boolean(fx) && (isScheduled || fx?.status === 'estimated'),
    }
  }

  function estimate(template: TransactionTemplate): TransactionTemplate {
    const { fx } = template
    const rate = fx && data.latestRates.get(fx.currency)
    if (!rate) return template
    return {
      ...template,
      amount: convertToKrw(fx.originalAmount, fx.currency, rate),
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
        toRow(`${rule.id}:${date}`, date, estimate(rule.template), true, {
          type: 'rule',
          id: rule.id,
        }),
    ),
    ...transactions
      .filter(isFuture)
      .map((t) =>
        toRow(t.id, t.date, t, true, { type: 'transaction', id: t.id }),
      ),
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
      rows: todayTransactions.map((t) =>
        toRow(t.id, t.date, t, false, {
          type: 'transaction',
          id: t.id,
        }),
      ),
    },
  }
}

export type HomeSummary = ReturnType<typeof buildHomeSummary>
