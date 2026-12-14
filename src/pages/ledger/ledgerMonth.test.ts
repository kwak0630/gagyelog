import { expect, it } from 'vitest'
import type { RecurringRule } from '@/domain/model'
import { getPeriodOfMonth } from '@/domain/period'
import { makeAccount, makeTemplate, makeTransaction } from '@/domain/testing'
import {
  buildLedgerMonth,
  formatTotals,
  getCalendarCells,
  type LedgerData,
} from './ledgerMonth'

const today = '2026-12-14'
const rule: RecurringRule = {
  id: 'rule',
  createdAt: 0,
  updatedAt: 0,
  deviceId: 'test',
  template: makeTemplate({ content: '구독', amount: 300 }),
  freq: 'monthly',
  interval: 1,
  dayOfMonth: 20,
  startDate: '2026-01-20',
  lastGeneratedDate: '2026-11-20',
}
const build = (month: string, data: Partial<LedgerData>) =>
  buildLedgerMonth(
    {
      accounts: [makeAccount({})],
      categories: [],
      tags: [],
      latestRates: new Map(),
      transactions: [],
      rules: [],
      ...data,
    },
    getPeriodOfMonth(month, 1),
    today,
  )

it('합계는 오늘까지만 세고, 예정 거래는 따로 모은다', () => {
  const ledger = build('2026-12', {
    rules: [rule],
    transactions: [
      makeTransaction({ id: '1', date: '2026-12-01', amount: 1_000 }),
      makeTransaction({ id: '2', kind: 'income', amount: 5_000 }),
      makeTransaction({ id: '3', kind: 'transfer', amount: 9_000, fee: 500 }),
      makeTransaction({ id: '4', kind: 'adjust', amount: 7_000 }),
      makeTransaction({ id: '5', date: '2026-12-18', amount: 70 }),
      makeTransaction({ id: '6', amount: 1, deletedAt: 1 }),
    ],
  })
  // 이체 수수료는 지출이고, 잔액 보정은 어느 쪽도 아니다
  expect(ledger).toMatchObject({ income: 5_000, expense: 1_500 })
  expect(ledger.scheduled.expense).toBe(370)
  expect(ledger.scheduled.rows.map(({ date }) => date)).toEqual([
    '2026-12-18',
    '2026-12-20',
  ])
  expect(ledger.days.map(({ date }) => date)).toEqual([today, '2026-12-01'])
  expect(ledger.byDate.get('2026-12-20')?.expense).toBe(300)
})

it('다음 달은 그 달의 예정 거래만, 지난달은 예정 없이 보여준다', () => {
  expect(
    build('2027-01', { rules: [rule] }).scheduled.rows.map((r) => r.date),
  ).toEqual(['2027-01-20'])
  expect(build('2026-11', { rules: [rule] }).scheduled.rows).toEqual([])
})

it('주 시작 요일과 월 시작일에 맞춰 달력을 채운다', () => {
  // 2026-12-01은 화요일
  const sunday = getCalendarCells(getPeriodOfMonth('2026-12', 1), 0)
  expect(sunday.slice(0, 3)).toEqual([undefined, undefined, '2026-12-01'])
  expect(sunday).toHaveLength(2 + 31)
  const custom = getCalendarCells(getPeriodOfMonth('2026-12', 25), 1)
  expect(custom.slice(0, 3)).toEqual([undefined, undefined, '2026-11-25'])
  expect(custom.at(-1)).toBe('2026-12-24')
})

it('수입과 지출 중 있는 것만 쓴다', () => {
  expect(formatTotals({ income: 35_000, expense: 500 })).toBe('+35,000 −500원')
  expect(formatTotals({ income: 0, expense: 0 })).toBeUndefined()
})
