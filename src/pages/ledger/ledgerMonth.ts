import { addDays } from 'date-fns'
import { sumExpense, sumIncome } from '@/domain/budget'
import { toDate, toDateString } from '@/domain/date'
import type { DateString, RecurringRule, Transaction } from '@/domain/model'
import { formatTransactionAmount } from '@/domain/money'
import type { Period } from '@/domain/period'
import {
  byLatest,
  createEntryRowBuilder,
  type EntryRow,
  type EntryRowSources,
} from '@/features/transaction'

export interface LedgerData extends EntryRowSources {
  /** 기간 안의 거래 */
  transactions: Transaction[]
  rules: RecurringRule[]
}

export interface LedgerDay {
  date: DateString
  rows: EntryRow[]
  income: number
  expense: number
}

export function groupByDay(rows: readonly EntryRow[]): LedgerDay[] {
  const days = new Map<DateString, EntryRow[]>()
  for (const row of rows) {
    const day = days.get(row.date)
    if (day) day.push(row)
    else days.set(row.date, [row])
  }
  return [...days].map(([date, dayRows]) => ({
    date,
    rows: dayRows,
    income: sumIncome(dayRows),
    expense: sumExpense(dayRows),
  }))
}

export function buildLedgerMonth(
  data: LedgerData,
  { start, end }: Period,
  today: DateString,
) {
  const builder = createEntryRowBuilder(data, today)
  const rows = data.transactions
    .filter(({ deletedAt }) => !deletedAt)
    .sort(byLatest)
    .map(builder.fromTransaction)

  // 합계는 홈과 같이 오늘까지 실제로 오간 돈만 센다.
  const actual = rows.filter(({ isScheduled }) => !isScheduled)
  const scheduled = [
    ...rows.filter(({ isScheduled }) => isScheduled),
    ...builder.fromRules(data.rules, end).filter(({ date }) => date >= start),
  ].sort((a, b) => a.date.localeCompare(b.date))

  return {
    income: sumIncome(actual),
    expense: sumExpense(actual),
    scheduled: {
      rows: scheduled,
      income: sumIncome(scheduled),
      expense: sumExpense(scheduled),
    },
    /** 최근 날짜부터. 예정 거래는 뺀다. */
    days: groupByDay(actual),
    /** 달력에서 날짜로 찾는다. 예정 거래도 들어 있다. */
    byDate: new Map(
      groupByDay([...actual, ...scheduled]).map((day) => [day.date, day]),
    ),
  }
}

export type LedgerMonth = ReturnType<typeof buildLedgerMonth>

/** 달력에 놓을 날짜. 앞의 빈칸은 undefined */
export function getCalendarCells(
  { start, end }: Period,
  weekStart: 0 | 1,
): (DateString | undefined)[] {
  const first = toDate(start)
  const blanks = (first.getDay() - weekStart + 7) % 7
  const cells: (DateString | undefined)[] = Array.from({ length: blanks })
  for (let n = 0; ; n++) {
    const date = toDateString(addDays(first, n))
    if (date > end) return cells
    cells.push(date)
  }
}

/** '+35,000 −54,850원'. 이체만 있으면 비운다. */
export function formatTotals({
  income,
  expense,
}: {
  income: number
  expense: number
}): string | undefined {
  const parts = [
    income !== 0 && formatTransactionAmount('income', income),
    expense !== 0 && formatTransactionAmount('expense', expense),
  ].filter(Boolean)
  return parts.length > 0 ? `${parts.join(' ')}원` : undefined
}
