import { addDays } from 'date-fns'
import {
  calculateBudgetPace,
  findMonthlyBudget,
  sumExpense,
} from '@/domain/budget'
import { toDate, toDateString } from '@/domain/date'
import type {
  Budget,
  DateString,
  RecurringRule,
  Transaction,
} from '@/domain/model'
import type { Period } from '@/domain/period'
import {
  byLatest,
  createEntryRowBuilder,
  type EntryRowSources,
} from '@/features/transaction'

/** 달이 바뀌어도 곧 나갈 돈이 보이도록 예산 기간과 별개로 본다. */
const UPCOMING_DAYS = 30

export const getUpcomingEnd = (today: DateString): DateString =>
  toDateString(addDays(toDate(today), UPCOMING_DAYS))

export interface HomeData extends EntryRowSources {
  /** 기간 시작부터 기간 끝과 getUpcomingEnd 중 늦은 날까지 */
  transactions: Transaction[]
  rules: RecurringRule[]
  budgets: Budget[]
}

export function buildHomeSummary(
  data: HomeData,
  period: Period,
  today: DateString,
) {
  const rows = createEntryRowBuilder(data, today)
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
    ...rows.fromRules(data.rules, horizon),
    ...transactions.filter(isFuture).map(rows.fromTransaction),
  ]
    .filter(({ kind }) => kind === 'expense' || kind === 'transfer')
    .sort((a, b) => a.date.localeCompare(b.date))
  const scheduled = sumExpense(upcoming.filter(isInPeriod))

  const budget = findMonthlyBudget(data.budgets, period.month)
  const todayTransactions = transactions
    .filter(({ date }) => date === today)
    .sort(byLatest)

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
      rows: todayTransactions.map(rows.fromTransaction),
    },
  }
}

export type HomeSummary = ReturnType<typeof buildHomeSummary>
