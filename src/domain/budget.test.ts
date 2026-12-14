import { expect, it } from 'vitest'
import { calculateBudgetPace, findMonthlyBudget, sumExpense } from './budget'
import type { Budget } from './model'
import { makeTransaction } from './testing'

const period = { month: '2026-12', start: '2026-12-01', end: '2026-12-31' }

it('하루 권장 지출은 예정 지출을 빼고 오늘을 포함한 남은 날로 나눈다', () => {
  expect(
    calculateBudgetPace({
      budget: 1_000_000,
      spent: 420_000,
      scheduled: 40_000,
      period,
      today: '2026-12-14',
    }),
  ).toEqual({
    percent: 42,
    remaining: 580_000,
    daysLeft: 18,
    dailyAllowance: 30_000,
    projected: 930_000,
  })
})

it('예산을 넘으면 권장 지출은 0, 남은 예산은 음수다', () => {
  const pace = calculateBudgetPace({
    budget: 100_000,
    spent: 120_000,
    scheduled: 0,
    period,
    today: '2026-12-31',
  })
  expect(pace).toMatchObject({
    percent: 120,
    remaining: -20_000,
    daysLeft: 1,
    dailyAllowance: 0,
  })
})

it('다 쓰기 전에는 100%로 보이지 않는다', () => {
  const pace = calculateBudgetPace({
    budget: 100_000,
    spent: 99_999,
    scheduled: 0,
    period,
    today: '2026-12-14',
  })
  expect(pace.percent).toBe(99)
})

it.each([
  ['지난 기간', '2027-01-05', 0, 50_000],
  ['아직 오지 않은 기간', '2026-11-20', 31, 0],
])('%s도 계산할 수 있다', (_, today, daysLeft, projected) => {
  expect(
    calculateBudgetPace({
      budget: 100_000,
      spent: 50_000,
      scheduled: 0,
      period,
      today,
    }),
  ).toMatchObject({ daysLeft, projected })
})

it('지출 합계는 환불과 이체 수수료를 반영하고 나머지는 뺀다', () => {
  expect(
    sumExpense([
      makeTransaction({ amount: 50_000 }),
      makeTransaction({ amount: -10_000 }),
      makeTransaction({ kind: 'transfer', amount: 300_000, fee: 500 }),
      makeTransaction({ kind: 'income', amount: 2_000_000 }),
      makeTransaction({ kind: 'adjust', amount: -7_000 }),
      makeTransaction({ amount: 9_000, deletedAt: 1 }),
    ]),
  ).toBe(40_500)
})

it('예산은 그 달까지 정한 것 중 가장 최근 것을 쓴다', () => {
  const budget = (startMonth: string, patch: Partial<Budget> = {}): Budget => ({
    id: startMonth,
    createdAt: 0,
    updatedAt: 0,
    deviceId: 'test',
    period: 'month',
    amount: 1,
    startMonth,
    carryOver: false,
    ...patch,
  })
  const budgets = [
    budget('2026-10'),
    budget('2027-01'),
    budget('2026-12'),
    budget('2026-11', { categoryId: '식비' }),
  ]
  expect(findMonthlyBudget(budgets, '2026-11')?.id).toBe('2026-10')
  expect(findMonthlyBudget(budgets, '2026-12')?.id).toBe('2026-12')
  expect(findMonthlyBudget(budgets, '2026-09')).toBeUndefined()
  expect(findMonthlyBudget(budgets, '2026-12', '식비')?.id).toBe('2026-11')

  // 0원은 그 달부터 예산을 없앤 것
  const removed = [...budgets, budget('2027-02', { amount: 0 })]
  expect(findMonthlyBudget(removed, '2027-01')?.id).toBe('2027-01')
  expect(findMonthlyBudget(removed, '2027-03')).toBeUndefined()
})
