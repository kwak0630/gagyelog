import type { Budget, DateString, MonthString, Transaction } from './model'
import { countDays, type Period } from './period'

type Summable = Pick<Transaction, 'kind' | 'amount' | 'fee' | 'deletedAt'>

/** 지출 합계. 이체 원금과 잔액 보정은 빼고 이체 수수료는 넣는다. */
export function sumExpense(transactions: readonly Summable[]): number {
  return transactions.reduce((sum, { kind, amount, fee = 0, deletedAt }) => {
    if (deletedAt) return sum
    if (kind === 'expense') return sum + amount
    if (kind === 'transfer') return sum + fee
    return sum
  }, 0)
}

/** 수입 합계. 잔액 보정은 수입이 아니다. */
export function sumIncome(transactions: readonly Summable[]): number {
  return transactions.reduce(
    (sum, { kind, amount, deletedAt }) =>
      kind === 'income' && !deletedAt ? sum + amount : sum,
    0,
  )
}

/**
 * 그 달에 적용되는 예산. 나중에 바꾼 예산은 바꾼 달부터 적용된다.
 * 금액이 0이면 그 달부터 예산을 없앤 것으로 본다.
 * @param categoryId 생략하면 전체 예산
 */
export function findMonthlyBudget(
  budgets: readonly Budget[],
  month: MonthString,
  categoryId?: string,
): Budget | undefined {
  const latest = budgets
    .filter(
      (budget) =>
        budget.period === 'month' &&
        budget.categoryId === categoryId &&
        !budget.deletedAt &&
        budget.startMonth <= month,
    )
    .sort((a, b) => b.startMonth.localeCompare(a.startMonth))
    .at(0)
  return latest && latest.amount > 0 ? latest : undefined
}

interface BudgetPaceInput {
  budget: number
  /** 기간 시작부터 오늘까지 쓴 금액 */
  spent: number
  /** 기간 안에 남아 있는 예정 지출 */
  scheduled: number
  period: Period
  today: DateString
}

export interface BudgetPace {
  /** 예산 사용률(%). 다 쓰기 전에 100%로 보이지 않게 내림한다. */
  percent: number
  /** 남은 예산. 넘게 썼으면 음수 */
  remaining: number
  /** 오늘을 포함한 남은 일수 */
  daysLeft: number
  /** 하루 권장 지출. 읽기 쉽게 10원 단위로 내린다. 쓸 돈이 없으면 0 */
  dailyAllowance: number
  /** 지금 속도로 쓰면 기간 끝에 예상되는 지출 */
  projected: number
}

export function calculateBudgetPace({
  budget,
  spent,
  scheduled,
  period,
  today,
}: BudgetPaceInput): BudgetPace {
  const totalDays = countDays(period.start, period.end)
  const clampDays = (days: number) => Math.min(totalDays, Math.max(0, days))
  const daysLeft = clampDays(countDays(today, period.end))
  const elapsedDays = clampDays(countDays(period.start, today))
  const remaining = budget - spent
  const available = Math.max(0, remaining - scheduled)

  return {
    percent:
      budget > 0 ? Math.floor((spent * 100) / budget) : spent > 0 ? 100 : 0,
    remaining,
    daysLeft,
    dailyAllowance:
      daysLeft > 0 ? Math.floor(available / daysLeft / 10) * 10 : 0,
    projected:
      elapsedDays > 0 ? Math.round((spent * totalDays) / elapsedDays) : 0,
  }
}
