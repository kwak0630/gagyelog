import { sumExpense, sumIncome } from '@/domain/budget'
import type { DateString } from '@/domain/model'
import { formatTransactionAmount } from '@/domain/money'
import type { EntryRow } from './entryRow'

/** 하루치 내역과 합계 */
export interface EntryDay {
  date: DateString
  rows: EntryRow[]
  income: number
  expense: number
}

export function groupByDay(rows: readonly EntryRow[]): EntryDay[] {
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
