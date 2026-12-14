import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { addWithUndo, updateWithUndo, type Undo } from '@/db/undo'
import { findMonthlyBudget } from '@/domain/budget'
import type { MonthString } from '@/domain/model'

export interface BudgetChange {
  /** 생략하면 전체 예산 */
  categoryId?: string
  /** 0이면 예산을 없앤다. */
  amount: number
}

/** 이번 달부터 적용한다. 지난달까지의 예산은 그대로 남는다. */
export async function saveBudgets(
  month: MonthString,
  changes: readonly BudgetChange[],
): Promise<Undo> {
  const undos: Undo[] = []
  await db.transaction('rw', db.budgets, async () => {
    const budgets = await db.budgets.toArray()
    for (const { categoryId, amount } of changes) {
      const current = findMonthlyBudget(budgets, month, categoryId)
      if ((current?.amount ?? 0) === amount) continue

      const thisMonth = budgets.find(
        (budget) =>
          budget.period === 'month' &&
          budget.categoryId === categoryId &&
          budget.startMonth === month &&
          !budget.deletedAt,
      )
      undos.push(
        thisMonth
          ? await updateWithUndo(db.budgets, thisMonth.id, { amount })
          : await addWithUndo(db.budgets, {
              ...createEntity(),
              period: 'month',
              categoryId,
              amount,
              startMonth: month,
              carryOver: false,
            }),
      )
    }
  })
  return async () => {
    for (const undo of undos) await undo()
  }
}
