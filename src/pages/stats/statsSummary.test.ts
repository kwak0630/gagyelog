import { expect, it } from 'vitest'
import type { Budget, Category } from '@/domain/model'
import { makeAccount, makeTransaction } from '@/domain/testing'
import { buildStats, type StatsData, type StatsQuery } from './statsSummary'

const entity = { createdAt: 0, updatedAt: 0, deviceId: 'test' }
const category = (id: string): Category => ({
  ...entity,
  id,
  kind: 'expense',
  name: id,
  icon: 'utensils',
  color: 'cat-1',
  order: 0,
})
const budget: Budget = {
  ...entity,
  id: 'budget',
  period: 'month',
  categoryId: '식비',
  amount: 20_000,
  startMonth: '2026-01',
  carryOver: false,
}
let id = 0
const spend = (date: string, amount: number, categoryId?: string) =>
  makeTransaction({ id: String(id++), date, amount, categoryId })

const build = (data: Partial<StatsData>, query: Partial<StatsQuery> = {}) =>
  buildStats(
    {
      accounts: [makeAccount({})],
      categories: [category('식비'), category('교통')],
      tags: [],
      latestRates: new Map(),
      transactions: [],
      rules: [],
      budgets: [],
      ...data,
    },
    {
      unit: 'month',
      today: '2026-12-14',
      monthStartDay: 1,
      weekStart: 0,
      ...query,
    },
  )

it('진행 중인 달은 앞선 달도 같은 날까지만 잘라 견준다', () => {
  const stats = build({
    firstDate: '2026-10-01',
    transactions: [
      spend('2026-10-14', 10_000, '식비'),
      spend('2026-10-15', 99_000, '식비'),
      spend('2026-11-02', 20_000, '식비'),
      spend('2026-11-03', 4_000, '교통'),
      spend('2026-12-01', 18_000, '식비'),
      spend('2026-12-02', 5_000),
      // 아직 오지 않은 날은 쓴 돈이 아니라 예상에만 들어간다
      spend('2026-12-20', 1_000, '식비'),
    ],
  })
  expect(stats.comparison).toMatchObject({
    count: 2,
    elapsedDays: 14,
    items: [
      { key: '식비', amount: 18_000, average: 15_000, change: 20 },
      { key: 'none', amount: 5_000, average: 0, change: undefined },
      { key: '교통', amount: 0, average: 2_000, change: -100 },
    ],
  })
  // 앱을 쓰기 전인 7~9월은 평균에서 뺀다
  expect(stats.average).toBe((109_000 + 24_000) / 2)
  expect(stats.averageCount).toBe(2)
  // 23,000 + 23,000 ÷ 14일 × 17일 + 예정 1,000을 천 원 단위로 올린 값
  expect(stats.projected).toBe(52_000)
})

it('지난달을 고르면 그 달 전체를 앞선 달 전체와 견준다', () => {
  const stats = build(
    {
      firstDate: '2026-10-01',
      transactions: [
        spend('2026-10-31', 10_000, '식비'),
        spend('2026-11-30', 15_000, '식비'),
      ],
      budgets: [budget],
    },
    { start: '2026-11-01' },
  )
  expect(stats.selected.name).toBe('11월')
  expect(stats.comparison).toMatchObject({
    count: 1,
    elapsedDays: undefined,
    items: [{ amount: 15_000, average: 10_000, change: 50 }],
  })
  expect(stats.categories).toMatchObject([{ share: 100, budget: 20_000 }])
})

it('분류별 금액을 모두 더하면 전체 지출과 같다', () => {
  const { categories, selected } = build({
    transactions: [
      spend('2026-12-01', 30_000, '식비'),
      spend('2026-12-02', 10_000),
      spend('2026-12-03', -5_000, '교통'),
      makeTransaction({ kind: 'transfer', amount: 9_000, fee: 500 }),
      makeTransaction({ kind: 'income', amount: 9_000, categoryId: '급여' }),
    ],
  })
  expect(categories.map(({ name, amount }) => [name, amount])).toEqual([
    ['식비', 30_000],
    ['분류 없음', 10_000],
    ['이체 수수료', 500],
    ['교통', -5_000],
  ])
  expect(selected.expense).toBe(35_500)
})

it('처음에는 평균도 비교도 예상도 없다', () => {
  expect(build({})).toMatchObject({
    average: undefined,
    comparison: undefined,
    projected: undefined,
    categories: [],
  })
})
