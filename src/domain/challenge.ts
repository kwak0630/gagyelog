import { differenceInCalendarDays, parseISO } from 'date-fns'
import { sumExpense } from './budget'
import type { Category, DateString, Transaction } from './model'

/** 친구에게 보이는 분류 한 칸. 금액 없이 비율(‰)만 둔다. */
export interface SharedCategory {
  name: string
  icon: string
  /** 'cat-1' 같은 토큰이나 '#rrggbb' */
  color: string
  share: number
}

/** 서버에 올리는 내 진행 상황. 금액·가게는 넣지 않는다. */
export interface SharedProgress {
  /** 목표 대비 쓴 비율. 1000 = 100% */
  progress: number
  categories: SharedCategory[]
}

export type ChallengeStatus = 'ok' | 'near' | 'over'

const UNCATEGORIZED: Omit<SharedCategory, 'share'> = {
  name: '분류 없음',
  icon: 'circle-dashed',
  color: 'cat-8',
}

/** 비율을 ‰ 정수로 나누되 합이 정확히 1000이 되게 가장 큰 나머지부터 1씩 더한다. */
function toPermille(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (total <= 0) return values.map(() => 0)
  const exact = values.map((value) => (value * 1000) / total)
  const result = exact.map(Math.floor)
  let rest = 1000 - result.reduce((sum, value) => sum + value, 0)
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction)
  for (const { index } of order) {
    if (rest-- <= 0) break
    result[index] += 1
  }
  return result
}

/** 챌린지 기간의 내 지출을 목표 대비 비율과 분류 비율로 바꾼다. */
export function calculateSharedProgress(
  transactions: readonly Transaction[],
  categories: readonly Category[],
  {
    startDate,
    endDate,
    goal,
  }: { startDate: DateString; endDate: DateString; goal: number },
): SharedProgress & { spent: number } {
  const inPeriod = transactions.filter(
    ({ date, deletedAt }) => !deletedAt && date >= startDate && date <= endDate,
  )
  const spent = Math.max(0, sumExpense(inPeriod))

  // 분류는 상위 분류로 묶는다. 환불로 음수가 된 분류는 비율에서 뺀다.
  const byCategory = new Map<string, number>()
  for (const t of inPeriod) {
    if (t.kind !== 'expense') continue
    const category = categories.find(({ id }) => id === t.categoryId)
    const key = category?.parentId ?? category?.id ?? ''
    byCategory.set(key, (byCategory.get(key) ?? 0) + t.amount)
  }
  const entries = [...byCategory].filter(([, amount]) => amount > 0)
  const shares = toPermille(entries.map(([, amount]) => amount))
  const shared = entries
    .map(([id], index) => {
      const category = categories.find((c) => c.id === id)
      const base = category
        ? { name: category.name, icon: category.icon, color: category.color }
        : UNCATEGORIZED
      return { ...base, share: shares[index] }
    })
    .filter(({ share }) => share > 0)
    .sort((a, b) => b.share - a.share)

  return {
    spent,
    progress: Math.min(100_000, Math.round((spent * 1000) / goal)),
    categories: shared,
  }
}

export function getChallengeStatus(progress: number): ChallengeStatus {
  if (progress > 1000) return 'over'
  if (progress >= 800) return 'near'
  return 'ok'
}

/** 오늘을 포함해 남은 날. 끝났으면 0 */
export function countRemainingDays(
  endDate: DateString,
  today: DateString,
): number {
  return Math.max(
    0,
    differenceInCalendarDays(parseISO(endDate), parseISO(today)) + 1,
  )
}

/** 남은 돈을 남은 날로 나눈 하루 권장 지출(원). 넘었거나 끝났으면 0 */
export function getChallengeDailyAllowance(
  goal: number,
  spent: number,
  endDate: DateString,
  today: DateString,
): number {
  const days = countRemainingDays(endDate, today)
  return days > 0 ? Math.max(0, Math.floor((goal - spent) / days)) : 0
}
