import {
  addMonths,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  setDate,
  subDays,
} from 'date-fns'
import { toDate, toDateString } from './date'
import type { DateString, MonthString } from './model'

/** 시작일과 끝일을 모두 포함한다. */
export interface DateRange {
  start: DateString
  end: DateString
}

/** 예산 기간 */
export interface Period extends DateRange {
  month: MonthString
}

export const shiftMonth = (month: MonthString, step: number): MonthString =>
  format(addMonths(toDate(`${month}-01`), step), 'yyyy-MM')

/** 그 달에 없는 날이면 말일로 당긴다. */
export function clampDayOfMonth(month: Date, day: number): Date {
  return setDate(month, Math.min(day, getDaysInMonth(month)))
}

// 날이 더 많이 들어 있는 달의 이름을 쓴다.
// 5일 시작이면 12/5~1/4가 12월, 25일 시작이면 11/25~12/24가 12월이다.
const startMonthOffset = (monthStartDay: number) =>
  monthStartDay > 15 ? -1 : 0

export function getPeriodOfMonth(
  month: MonthString,
  monthStartDay: number,
): Period {
  const startMonth = addMonths(
    toDate(`${month}-01`),
    startMonthOffset(monthStartDay),
  )
  const nextStart = clampDayOfMonth(addMonths(startMonth, 1), monthStartDay)
  return {
    month,
    start: toDateString(clampDayOfMonth(startMonth, monthStartDay)),
    end: toDateString(subDays(nextStart, 1)),
  }
}

export function getPeriodContaining(
  date: DateString,
  monthStartDay: number,
): Period {
  const month = toDate(`${date.slice(0, 7)}-01`)
  const periods = [-1, 0, 1].map((offset) =>
    getPeriodOfMonth(
      format(addMonths(month, offset), 'yyyy-MM'),
      monthStartDay,
    ),
  )
  const period = periods.find(({ start, end }) => start <= date && date <= end)
  if (!period) throw new Error(`기간을 계산할 수 없는 날짜예요: ${date}`)
  return period
}

/** 시작일과 끝일을 모두 세는 날수 */
export function countDays(start: DateString, end: DateString): number {
  return differenceInCalendarDays(toDate(end), toDate(start)) + 1
}

/** '11/25 ~ 12/24' */
export function formatPeriod({ start, end }: DateRange): string {
  const short = (date: DateString) =>
    date.slice(5).split('-').map(Number).join('/')
  return `${short(start)} ~ ${short(end)}`
}
