import {
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import type { DateString } from '@/domain/model'

export type PeriodChoice = 'thisWeek' | 'nextWeek' | 'thisMonth'

export const PERIOD_OPTIONS: { value: PeriodChoice; label: string }[] = [
  { value: 'thisWeek', label: '이번 주' },
  { value: 'nextWeek', label: '다음 주' },
  { value: 'thisMonth', label: '이번 달' },
]

const toDate = (date: Date): DateString => format(date, 'yyyy-MM-dd')

/** 주 시작 요일 설정을 따라 기간을 정한다. */
export function getChallengePeriod(
  choice: PeriodChoice,
  today: DateString,
  weekStartsOn: 0 | 1,
): { startDate: DateString; endDate: DateString } {
  const day = parseISO(today)
  if (choice === 'thisMonth') {
    return {
      startDate: toDate(startOfMonth(day)),
      endDate: toDate(endOfMonth(day)),
    }
  }
  const base = choice === 'nextWeek' ? addWeeks(day, 1) : day
  return {
    startDate: toDate(startOfWeek(base, { weekStartsOn })),
    endDate: toDate(endOfWeek(base, { weekStartsOn })),
  }
}
