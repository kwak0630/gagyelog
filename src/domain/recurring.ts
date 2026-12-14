import {
  addDays,
  addMonths,
  addYears,
  getDaysInMonth,
  startOfMonth,
} from 'date-fns'
import { toDate, toDateString } from './date'
import type { DateString, RecurringRule } from './model'
import { clampDayOfMonth } from './period'

type Schedule = Pick<
  RecurringRule,
  | 'freq'
  | 'interval'
  | 'dayOfMonth'
  | 'weekday'
  | 'startDate'
  | 'endDate'
  | 'lastGeneratedDate'
>

/** n번째 반복 날짜. 앞 날짜가 아닌 기준일에서 계산해 31일 → 28일 → 28일로 밀리지 않는다. */
function getNthDate(rule: Schedule, n: number): Date {
  const start = toDate(rule.startDate)
  const step = n * rule.interval
  switch (rule.freq) {
    case 'daily':
      return addDays(start, step)
    case 'weekly': {
      const weekday = rule.weekday ?? start.getDay()
      const daysToFirst = (weekday - start.getDay() + 7) % 7
      return addDays(start, daysToFirst + step * 7)
    }
    case 'monthly': {
      const month = addMonths(startOfMonth(start), step)
      const day = rule.dayOfMonth ?? start.getDate()
      return clampDayOfMonth(
        month,
        day === 'last' ? getDaysInMonth(month) : day,
      )
    }
    case 'yearly':
      return addYears(start, step)
  }
}

/** from~to(양 끝 포함) 사이에 아직 거래로 만들지 않은 반복 날짜 */
export function getPendingDates(
  rule: Schedule,
  from: DateString,
  to: DateString,
): DateString[] {
  if (!Number.isInteger(rule.interval) || rule.interval < 1) {
    throw new Error('반복 간격은 1 이상의 정수여야 해요.')
  }
  const { startDate, endDate, lastGeneratedDate } = rule
  const until = endDate && endDate < to ? endDate : to
  const dates: DateString[] = []

  for (let n = 0; ; n++) {
    const date = toDateString(getNthDate(rule, n))
    if (date > until) return dates
    if (date < startDate || date < from) continue
    if (lastGeneratedDate && date <= lastGeneratedDate) continue
    dates.push(date)
  }
}

export interface ScheduledTransaction {
  rule: RecurringRule
  date: DateString
}

/** 여러 규칙의 예정 거래를 날짜순으로 모은다. 저장하지 않고 화면에만 쓴다. */
export function getScheduledTransactions(
  rules: readonly RecurringRule[],
  from: DateString,
  to: DateString,
): ScheduledTransaction[] {
  return rules
    .filter((rule) => !rule.deletedAt)
    .flatMap((rule) =>
      getPendingDates(rule, from, to).map((date) => ({ rule, date })),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
}
