import { addDays, addWeeks, startOfWeek } from 'date-fns'
import { toDate, toDateString } from './date'
import type { DateString } from './model'
import {
  countDays,
  getPeriodContaining,
  getPeriodOfMonth,
  shiftMonth,
  type DateRange,
} from './period'

export const STATS_UNITS = ['week', 'month', 'year'] as const
export type StatsUnit = (typeof STATS_UNITS)[number]

interface CalendarRule {
  monthStartDay: number
  weekStart: 0 | 1
}

export interface StatsRange extends DateRange {
  /** '12월', '2026년', '12/7 ~ 12/13' */
  name: string
  /** 막대 아래에 쓰는 짧은 이름 */
  shortName: string
}

/** 오늘이 든 기간까지 count개를 오래된 것부터 돌려준다. */
export function getRecentRanges(
  unit: StatsUnit,
  count: number,
  today: DateString,
  { monthStartDay, weekStart }: CalendarRule,
): StatsRange[] {
  const current = getPeriodContaining(today, monthStartDay).month
  return Array.from({ length: count }, (_, index) => {
    const offset = index - count + 1
    switch (unit) {
      case 'week': {
        const first = addWeeks(
          startOfWeek(toDate(today), { weekStartsOn: weekStart }),
          offset,
        )
        const range = {
          start: toDateString(first),
          end: toDateString(addDays(first, 6)),
        }
        const shortName = formatShort(range.start)
        return {
          ...range,
          name: `${shortName} ~ ${formatShort(range.end)}`,
          shortName,
        }
      }
      case 'month': {
        const { month, start, end } = getPeriodOfMonth(
          shiftMonth(current, offset),
          monthStartDay,
        )
        const name = `${Number(month.slice(5))}월`
        return { start, end, name, shortName: name }
      }
      case 'year': {
        const year = String(Number(current.slice(0, 4)) + offset)
        return {
          start: getPeriodOfMonth(`${year}-01`, monthStartDay).start,
          end: getPeriodOfMonth(`${year}-12`, monthStartDay).end,
          name: `${year}년`,
          shortName: year,
        }
      }
    }
  })
}

const formatShort = (date: DateString) =>
  date.slice(5).split('-').map(Number).join('/')

/**
 * 기간의 대부분을 적었는지. 앱을 쓰기 전이나 중간에 쓰기 시작한 기간을 평균에 넣으면
 * 평균이 실제보다 낮아진다.
 */
export function isCovered(
  range: DateRange,
  firstDate: DateString | undefined,
): boolean {
  if (!firstDate || firstDate > range.end) return false
  if (firstDate <= range.start) return true
  return (
    countDays(firstDate, range.end) >=
    countDays(range.start, range.end) * COVERED_RATIO
  )
}
const COVERED_RATIO = 0.75

/** 원 단위로 반올림한 평균. 값이 없으면 undefined */
export function average(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length)
}

/** 며칠 안 된 지출로 예상하면 크게 빗나가 이만큼은 기다린다. */
const MIN_DAYS: Record<StatsUnit, number> = { week: 2, month: 4, year: 14 }

interface ProjectionInput {
  unit: StatsUnit
  range: DateRange
  today: DateString
  /** 처음 적은 날. 기간 중간에 쓰기 시작했으면 그날부터 속도를 잰다. */
  firstDate: DateString | undefined
  /** 오늘까지 쓴 돈 */
  spent: number
  /** 그중 반복 거래로 나간 돈 */
  recurring: number
  /** 기간 끝까지 예정된 지출 */
  scheduled: number
}

/**
 * 지금 속도로 쓰면 기간 끝에 예상되는 지출. 아직 예상하기 이르면 undefined
 *
 * 월세나 구독처럼 반복되는 돈은 매일 나가지 않으므로 속도에서 빼고 예정 지출로 더한다.
 */
export function projectExpense({
  unit,
  range,
  today,
  firstDate,
  spent,
  recurring,
  scheduled,
}: ProjectionInput): number | undefined {
  if (!firstDate) return undefined
  const start = firstDate > range.start ? firstDate : range.start
  const elapsed = countDays(start, today)
  if (elapsed < MIN_DAYS[unit]) return undefined
  const daysAfterToday = countDays(today, range.end) - 1
  if (daysAfterToday === 0) return spent + scheduled
  const daily = Math.max(0, spent - recurring)
  const projected = spent + (daily * daysAfterToday) / elapsed + scheduled
  // 어림한 값이 정확해 보이지 않게 천 원 단위로 올린다.
  return Math.ceil(projected / 1000) * 1000
}
