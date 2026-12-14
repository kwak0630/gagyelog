import { formatMoney } from '@/domain/money'
import type { StatsUnit } from '@/domain/stats'
import { cn } from '@/lib/utils'
import type { CategoryComparison, Stats } from './statsSummary'

interface CategoryComparisonCardProps {
  unit: StatsUnit
  comparison: Stats['comparison']
}

const COUNT_UNITS: Record<StatsUnit, string> = {
  week: '주',
  month: '개월',
  year: '년',
}

export function CategoryComparisonCard({
  unit,
  comparison,
}: CategoryComparisonCardProps) {
  if (!comparison || comparison.items.length === 0) return null
  const { count, elapsedDays, items } = comparison
  const max = Math.max(...items.flatMap((i) => [i.amount, i.average]))
  return (
    <section
      aria-label="분류별 평균 비교"
      className="rounded-lg bg-surface px-4 pt-4 pb-2"
    >
      <h2 className="font-semibold">분류별 평균 비교</h2>
      <p className="text-caption text-ink-muted">
        {elapsedDays === undefined
          ? `앞선 ${count}${COUNT_UNITS[unit]} 평균과 견줬어요.`
          : `${elapsedDays}일째까지, 앞선 ${count}${COUNT_UNITS[unit]} 같은 기간 평균과 견줬어요.`}{' '}
        세로선이 평균이에요.
      </p>
      <ul className="mt-1 divide-y divide-line">
        {items.map((item) => (
          <ComparisonRow key={item.key} item={item} max={max} />
        ))}
      </ul>
    </section>
  )
}

function ComparisonRow({
  item,
  max,
}: {
  item: CategoryComparison
  max: number
}) {
  const { name, amount, average, change } = item
  const toWidth = (value: number) =>
    `${Math.min(100, Math.max(0, (value * 100) / max))}%`
  return (
    <li className="py-2.5">
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className="text-amount whitespace-nowrap tabular-nums">
          {formatMoney(amount)}원
        </span>
        <span
          className={cn(
            'min-w-14 rounded-sm bg-surface-muted px-1.5 text-center text-caption font-semibold whitespace-nowrap text-ink-muted tabular-nums',
            (change === undefined || change > 0) && 'text-warning',
            change !== undefined && change < 0 && 'text-success',
          )}
        >
          {formatChange(change)}
        </span>
        <span className="sr-only">평균 {formatMoney(average)}원</span>
      </div>
      <div
        aria-hidden
        className="relative mt-1.5 h-1.5 rounded-full bg-surface-muted"
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: toWidth(amount) }}
        />
        <div
          className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-ink"
          style={{ left: toWidth(average) }}
        />
      </div>
    </li>
  )
}

function formatChange(change: number | undefined): string {
  if (change === undefined) return '새로 씀'
  if (change === 0) return '같음'
  // 아주 적게 쓰던 분류는 비율이 끝없이 커진다.
  if (change >= 1000) return '10배 넘게'
  return `${change > 0 ? '+' : '−'}${Math.abs(change)}%`
}
