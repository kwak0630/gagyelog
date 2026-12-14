import { expect, it } from 'vitest'
import type { RecurringRule } from './model'
import { makeTemplate } from './testing'
import { getPendingDates, getScheduledTransactions } from './recurring'

const base = { interval: 1, startDate: '2027-01-31' }

it.each([
  [
    '매일 3일마다',
    { ...base, freq: 'daily', interval: 3 },
    '2027-02-07',
    ['2027-01-31', '2027-02-03', '2027-02-06'],
  ],
  // 1/31은 일요일, 첫 수요일은 2/3
  [
    '격주 수요일',
    { ...base, freq: 'weekly', interval: 2, weekday: 3 },
    '2027-02-20',
    ['2027-02-03', '2027-02-17'],
  ],
  [
    '매월 31일은 짧은 달만 말일로 당긴다',
    { ...base, freq: 'monthly' },
    '2027-04-30',
    ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'],
  ],
  [
    '매월 말일',
    { ...base, freq: 'monthly', dayOfMonth: 'last' },
    '2027-03-31',
    ['2027-01-31', '2027-02-28', '2027-03-31'],
  ],
  [
    '시작일보다 앞선 날은 다음 달부터',
    { ...base, freq: 'monthly', dayOfMonth: 5 },
    '2027-03-31',
    ['2027-02-05', '2027-03-05'],
  ],
  [
    '2월 29일은 평년에 28일',
    { interval: 1, startDate: '2028-02-29', freq: 'yearly' },
    '2032-12-31',
    ['2028-02-29', '2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29'],
  ],
] as const)('%s', (_, rule, to, expected) => {
  expect(getPendingDates(rule, '2027-01-01', to)).toEqual(expected)
})

it('이미 만든 날짜, 조회 범위 밖, 종료일 뒤는 뺀다', () => {
  const rule = {
    freq: 'daily',
    interval: 1,
    startDate: '2026-12-01',
    endDate: '2026-12-16',
    lastGeneratedDate: '2026-12-13',
  } as const
  expect(getPendingDates(rule, '2026-12-10', '2026-12-31')).toEqual([
    '2026-12-14',
    '2026-12-15',
    '2026-12-16',
  ])
  expect(getPendingDates(rule, '2026-12-16', '2026-12-31')).toEqual([
    '2026-12-16',
  ])
})

it('간격이 0이면 무한히 돌지 않고 오류를 낸다', () => {
  expect(() =>
    getPendingDates({ ...base, freq: 'daily', interval: 0 }, '', '2027-12-31'),
  ).toThrow()
})

it('여러 규칙의 예정 거래를 날짜순으로 모으고 지운 규칙은 뺀다', () => {
  const rule = (id: string, dayOfMonth: number, deletedAt?: number) =>
    ({
      id,
      createdAt: 0,
      updatedAt: 0,
      deviceId: 'test',
      deletedAt,
      template: makeTemplate(),
      freq: 'monthly',
      interval: 1,
      dayOfMonth,
      startDate: '2026-01-01',
    }) satisfies RecurringRule
  const scheduled = getScheduledTransactions(
    [rule('월세', 25), rule('구독', 18), rule('해지', 20, 1)],
    '2026-12-14',
    '2026-12-31',
  )
  expect(scheduled.map(({ rule, date }) => [rule.id, date])).toEqual([
    ['구독', '2026-12-18'],
    ['월세', '2026-12-25'],
  ])
})
