import { describe, expect, it } from 'vitest'
import { toDateString } from './date'
import { countDays, getPeriodContaining, getPeriodOfMonth } from './period'

it.each([
  // [오늘, 월 시작일, 이름, 시작, 끝]
  ['2026-12-14', 1, '2026-12', '2026-12-01', '2026-12-31'],
  ['2026-12-14', 25, '2026-12', '2026-11-25', '2026-12-24'],
  ['2026-12-25', 25, '2027-01', '2026-12-25', '2027-01-24'],
  ['2027-01-04', 5, '2026-12', '2026-12-05', '2027-01-04'],
  ['2027-01-05', 5, '2027-01', '2027-01-05', '2027-02-04'],
  // 31일 시작: 없는 달은 말일에 시작한다
  ['2027-02-27', 31, '2027-02', '2027-01-31', '2027-02-27'],
  ['2027-02-28', 31, '2027-03', '2027-02-28', '2027-03-30'],
])('%s, 월 시작일 %s일 → %s', (today, startDay, month, start, end) => {
  expect(getPeriodContaining(today, startDay)).toEqual({ month, start, end })
})

describe('월 시작일 1~31 모두', () => {
  it.each(Array.from({ length: 31 }, (_, i) => i + 1))(
    '%s일: 이어지는 기간 사이에 빈 날이나 겹치는 날이 없다',
    (startDay) => {
      // 윤년 2028년 2월을 포함한다.
      const months = Array.from({ length: 30 }, (_, i) =>
        toDateString(new Date(2026, i, 1)).slice(0, 7),
      )
      const periods = months.map((m) => getPeriodOfMonth(m, startDay))
      periods.slice(1).forEach((period, i) => {
        expect(countDays(periods[i].end, period.start)).toBe(2)
      })
    },
  )
})
