import { toCategoryCss } from '@/lib/categoryColor'
import { addDays } from 'date-fns'
import { findMonthlyBudget, sumExpense } from '@/domain/budget'
import { toDate, toDateString } from '@/domain/date'
import type {
  Budget,
  Category,
  DateString,
  RecurringRule,
  Transaction,
} from '@/domain/model'
import { countDays, getPeriodContaining, type DateRange } from '@/domain/period'
import {
  average,
  getRecentRanges,
  isCovered,
  projectExpense,
  type StatsRange,
  type StatsUnit,
} from '@/domain/stats'
import {
  createEntryRowBuilder,
  type EntryRowSources,
} from '@/features/transaction'

/** 막대로 보여주는 기간 수 */
const BAR_COUNT = 6
/** 분류별 비교에서 평균을 내는 앞선 기간 수 */
export const COMPARE_COUNT = 3

/** 분류가 없는 지출과 이체 수수료도 합계에서 빠지지 않게 자리를 둔다. */
export const NO_CATEGORY = 'none'
export const TRANSFER_FEE = 'fee'

export interface StatsData extends EntryRowSources {
  /** 처음 적은 날 */
  firstDate?: DateString
  /** getStatsWindow 안의 거래 */
  transactions: Transaction[]
  rules: RecurringRule[]
  budgets: Budget[]
}

export interface StatsQuery {
  unit: StatsUnit
  /** 고른 기간의 시작일. 없거나 화면에 없는 기간이면 지금 기간 */
  start?: DateString
  today: DateString
  monthStartDay: number
  weekStart: 0 | 1
}

const getRanges = ({ unit, today, ...rule }: StatsQuery) =>
  getRecentRanges(unit, BAR_COUNT + COMPARE_COUNT, today, rule)

/** 통계를 내는 데 필요한 거래의 범위 */
export function getStatsWindow(query: StatsQuery): DateRange {
  const ranges = getRanges(query)
  return { start: ranges[0].start, end: ranges[ranges.length - 1].end }
}

/** 지출을 어느 분류로 셀지. 지출이 아니면 undefined */
export function getExpenseKey({
  kind,
  fee,
  categoryId,
}: Transaction): string | undefined {
  if (kind === 'expense') return categoryId ?? NO_CATEGORY
  return kind === 'transfer' && fee ? TRANSFER_FEE : undefined
}

export interface CategoryLabel {
  name: string
  iconName?: string
  /** CSS 색 */
  color: string
}

export function getCategoryLabel(
  key: string,
  categories: readonly Category[],
): CategoryLabel {
  if (key === TRANSFER_FEE) {
    return {
      name: '이체 수수료',
      iconName: 'arrow-left-right',
      color: 'var(--ink)',
    }
  }
  const category = categories.find(({ id }) => id === key)
  return category
    ? {
        name: category.name,
        iconName: category.icon,
        color: toCategoryCss(category.color),
      }
    : { name: '분류 없음', color: 'var(--ink-muted)' }
}

export interface StatsBar extends StatsRange {
  expense: number
  isCurrent: boolean
}

export interface CategoryStat extends CategoryLabel {
  key: string
  amount: number
  /** 쓴 돈 가운데 차지하는 비율(%) */
  share: number
  budget?: number
}

export interface CategoryComparison extends CategoryLabel {
  key: string
  amount: number
  average: number
  /** 평균보다 늘어난 비율(%). 평균이 0이면 undefined */
  change?: number
}

export function buildStats(data: StatsData, query: StatsQuery) {
  const { unit, today, monthStartDay } = query
  const { firstDate, categories } = data
  const ranges = getRanges(query)
  const actual = data.transactions.filter(
    (t) => !t.deletedAt && t.date <= today,
  )
  const getIn = ({ start, end }: DateRange) =>
    actual.filter(({ date }) => start <= date && date <= end)

  const visible = ranges.slice(COMPARE_COUNT)
  const bars: StatsBar[] = visible.map((range, index) => ({
    ...range,
    expense: sumExpense(getIn(range)),
    isCurrent: index === visible.length - 1,
  }))
  const current = bars[bars.length - 1]
  const selected = bars.find(({ start }) => start === query.start) ?? current
  const covered = bars.filter(
    (bar) => !bar.isCurrent && isCovered(bar, firstDate),
  )

  // 지금 기간 끝까지의 예상
  const rows = createEntryRowBuilder(data, today)
  const scheduled = [
    ...data.transactions
      .filter((t) => !t.deletedAt && today < t.date && t.date <= current.end)
      .map(rows.fromTransaction),
    ...rows.fromRules(data.rules, current.end),
  ]
  const projected = projectExpense({
    unit,
    range: current,
    today,
    firstDate,
    spent: current.expense,
    recurring: sumExpense(
      getIn(current).filter(({ recurringRuleId }) => recurringRuleId),
    ),
    scheduled: sumExpense(scheduled),
  })

  // 고른 기간의 분류별 지출
  const month = getPeriodContaining(selected.start, monthStartDay).month
  const amounts = sumByCategory(getIn(selected))
  const positiveTotal = [...amounts.values()].reduce(
    (sum, amount) => sum + Math.max(0, amount),
    0,
  )
  const categoryStats: CategoryStat[] = [...amounts]
    .filter(([, amount]) => amount !== 0)
    .map(([key, amount]) => ({
      key,
      ...getCategoryLabel(key, categories),
      amount,
      share: amount > 0 ? Math.round((amount * 100) / positiveTotal) : 0,
      budget:
        unit === 'month'
          ? findMonthlyBudget(data.budgets, month, key)?.amount
          : undefined,
    }))
    .sort((a, b) => b.amount - a.amount)

  return {
    bars,
    selected,
    projected,
    average: average(covered.map(({ expense }) => expense)),
    averageCount: covered.length,
    categories: categoryStats,
    comparison: compare(),
  }

  /** 진행 중인 기간은 앞선 기간도 같은 날수만큼만 잘라 견준다. */
  function compare() {
    const index = ranges.findIndex(({ start }) => start === selected.start)
    const elapsedDays = selected.isCurrent
      ? countDays(selected.start, today)
      : undefined
    const previous = ranges
      .slice(index - COMPARE_COUNT, index)
      .filter((range) => isCovered(range, firstDate))
      .map(({ start, end }) => {
        const sameDay =
          elapsedDays === undefined
            ? end
            : toDateString(addDays(toDate(start), elapsedDays - 1))
        return sumByCategory(
          getIn({ start, end: sameDay < end ? sameDay : end }),
        )
      })
    if (previous.length === 0) return undefined

    const keys = new Set([
      ...amounts.keys(),
      ...previous.flatMap((m) => [...m.keys()]),
    ])
    const items: CategoryComparison[] = [...keys]
      .map((key) => {
        const amount = amounts.get(key) ?? 0
        const usual = average(previous.map((m) => m.get(key) ?? 0)) ?? 0
        return {
          key,
          ...getCategoryLabel(key, categories),
          amount,
          average: usual,
          change:
            usual > 0
              ? Math.round(((amount - usual) * 100) / usual)
              : undefined,
        }
      })
      .filter((item) => item.amount > 0 || item.average > 0)
      .sort((a, b) => b.amount - a.amount || b.average - a.average)
    return { count: previous.length, elapsedDays, items }
  }
}

function sumByCategory(transactions: Transaction[]): Map<string, number> {
  const sums = new Map<string, number>()
  for (const transaction of transactions) {
    const key = getExpenseKey(transaction)
    if (!key) continue
    sums.set(key, (sums.get(key) ?? 0) + sumExpense([transaction]))
  }
  return sums
}

export type Stats = ReturnType<typeof buildStats>
