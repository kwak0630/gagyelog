import { expect, it } from 'vitest'
import type {
  Category,
  RecurringRule,
  TransactionTemplate,
} from '@/domain/model'
import { getPeriodContaining } from '@/domain/period'
import { makeAccount, makeTemplate, makeTransaction } from '@/domain/testing'
import { buildHomeSummary, type HomeData } from './homeSummary'

const today = '2026-12-14'
const period = getPeriodContaining(today, 1)
const entity = { createdAt: 0, updatedAt: 0, deviceId: 'test' }

const food: Category = {
  ...entity,
  id: 'food',
  kind: 'expense',
  name: '식비',
  icon: 'utensils',
  color: 'cat-1',
  order: 0,
}
const monthly = (
  dayOfMonth: number,
  template: Partial<TransactionTemplate>,
): RecurringRule => ({
  ...entity,
  id: `rule-${dayOfMonth}`,
  template: makeTemplate(template),
  freq: 'monthly',
  interval: 1,
  dayOfMonth,
  startDate: '2026-01-01',
})

function build(data: Partial<HomeData>) {
  return buildHomeSummary(
    {
      accounts: [makeAccount({})],
      categories: [food],
      tags: [],
      transactions: [],
      rules: [],
      budgets: [],
      latestRates: new Map([['USD', '1400']]),
      ...data,
    },
    period,
    today,
  )
}

it('오늘까지 쓴 돈과 앞으로 나갈 돈을 나눈다', () => {
  const summary = build({
    transactions: [
      makeTransaction({ id: '1', date: '2026-12-01', amount: 10_000 }),
      makeTransaction({ id: '2', date: today, amount: 5_000 }),
      makeTransaction({ id: '3', date: '2026-12-20', amount: 700 }),
    ],
    rules: [
      monthly(25, { kind: 'expense', content: '구독', amount: 300 }),
      // 기간이 끝난 뒤의 결제는 목록에만 나온다
      monthly(5, { kind: 'expense', content: '보험', amount: 9_999 }),
      // 이체는 예산을 쓰지 않는다
      monthly(28, { kind: 'transfer', content: '카드 대금', amount: 50_000 }),
      monthly(26, { kind: 'income', content: '월급', amount: 1 }),
    ],
  })
  expect(summary.spent).toBe(15_000)
  expect(summary.scheduled).toBe(1_000)
  expect(summary.upcoming.map(({ date }) => date)).toEqual([
    '2026-12-20',
    '2026-12-25',
    '2026-12-28',
    '2027-01-05',
  ])
})

it('오늘 내역은 늦은 시각부터, 내용이 없으면 분류 이름으로 보여준다', () => {
  const { rows, spent } = build({
    transactions: [
      makeTransaction({
        id: '점심',
        time: '12:40',
        amount: 9_000,
        categoryId: 'food',
      }),
      makeTransaction({
        id: '저녁',
        time: '19:00',
        amount: 500,
        content: '빵',
      }),
      makeTransaction({ id: '지움', amount: 1, deletedAt: 1 }),
    ],
  }).today
  expect(spent).toBe(9_500)
  expect(rows.map(({ title }) => title)).toEqual(['빵', '식비'])
  expect(rows[1].meta).toEqual(['식비', '통장', '12:40'])
})

it('외화 예정 거래는 원래 금액과 예상 상태를 함께 알린다', () => {
  const [row] = build({
    rules: [
      monthly(15, {
        kind: 'expense',
        amount: 18_778,
        fx: {
          currency: 'USD',
          originalAmount: 1349,
          rate: '1392',
          rateDate: today,
          rateSource: 'api',
          status: 'confirmed',
        },
      }),
    ],
  }).upcoming
  expect(row).toMatchObject({
    meta: ['USD 13.49', '통장'],
    isEstimated: true,
    // 저장된 환율이 아니라 최근 환율 1,400원으로 어림한다
    amount: 18_886,
  })
})
