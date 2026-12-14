import { beforeEach, expect, it } from 'vitest'
import { db } from '@/db/db'
import { resetDatabase } from '@/db/sampleData'
import { findMonthlyBudget } from '@/domain/budget'
import { saveBudgets } from './budgetRepository'

beforeEach(resetDatabase)

const getAmount = async (month: string, categoryId?: string) =>
  findMonthlyBudget(await db.budgets.toArray(), month, categoryId)?.amount

it('예산을 바꾸거나 없애도 지난달 예산은 그대로 남는다', async () => {
  await saveBudgets('2026-11', [{ amount: 500 }])
  await saveBudgets('2026-12', [{ amount: 700 }])
  expect(await getAmount('2026-11')).toBe(500)
  expect(await getAmount('2027-01')).toBe(700)

  await saveBudgets('2026-12', [{ amount: 0 }])
  expect(await getAmount('2026-11')).toBe(500)
  expect(await getAmount('2026-12')).toBeUndefined()
  // 같은 달에 다시 정하면 새로 쌓지 않고 고친다
  expect(await db.budgets.count()).toBe(2)
})

it('바뀌지 않은 예산은 저장하지 않고, 한 번에 되돌린다', async () => {
  await saveBudgets('2026-12', [{ amount: 500 }])
  const undo = await saveBudgets('2026-12', [
    { amount: 900 },
    { categoryId: 'food', amount: 300 },
    { categoryId: 'car', amount: 0 },
  ])
  expect(await db.budgets.count()).toBe(2)
  expect(await getAmount('2026-12', 'food')).toBe(300)
  await undo()
  expect(await getAmount('2026-12')).toBe(500)
  expect(await getAmount('2026-12', 'food')).toBeUndefined()
})
