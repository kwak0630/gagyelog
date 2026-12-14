import { ChevronRight } from 'lucide-react'
import { createElement } from 'react'
import { Link } from 'react-router'
import { Pie, PieChart, ResponsiveContainer } from 'recharts'
import { formatCompactMoney, formatMoney } from '@/domain/money'
import type { DateRange } from '@/domain/period'
import { getIcon } from '@/lib/icons'
import { cn } from '@/lib/utils'
import type { CategoryStat } from './statsSummary'

interface CategoryShareProps {
  categories: CategoryStat[]
  total: number
  range: DateRange
}

export function CategoryShare({
  categories,
  total,
  range,
}: CategoryShareProps) {
  const slices = categories
    .filter(({ amount }) => amount > 0)
    .map(({ key, amount, color }) => ({ key, amount, fill: color }))

  return (
    <section aria-label="분류별 지출" className="rounded-lg bg-surface p-4">
      <h2 className="font-semibold">분류별 지출</h2>
      {categories.length === 0 ? (
        <p className="mt-1 text-ink-muted">아직 쓴 돈이 없어요.</p>
      ) : (
        <>
          {/* 조각과 같은 순서로 아래 목록에 이름과 금액이 모두 있다. */}
          <div aria-hidden className="relative mx-auto my-3 size-44">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 176, height: 176 }}
            >
              <PieChart accessibilityLayer={false}>
                <Pie
                  data={slices}
                  dataKey="amount"
                  nameKey="key"
                  innerRadius="68%"
                  outerRadius="100%"
                  startAngle={90}
                  endAngle={-270}
                  // 맞닿은 조각은 테두리가 아니라 바탕색 틈으로 나눈다.
                  stroke="var(--surface)"
                  strokeWidth={slices.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-caption text-ink-muted">합계</span>
              <span className="text-title tabular-nums">
                {formatCompactMoney(total)}원
              </span>
            </div>
          </div>
          <ul className="divide-y divide-line">
            {categories.map((category) => (
              <CategoryRow
                key={category.key}
                category={category}
                range={range}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

interface CategoryRowProps {
  category: CategoryStat
  range: DateRange
}

function CategoryRow({ category, range }: CategoryRowProps) {
  const { key, name, iconName, color, amount, share, budget } = category
  const percent = budget ? Math.floor((amount * 100) / budget) : 0
  return (
    <li>
      <Link
        to={`/stats/${key}?start=${range.start}&end=${range.end}`}
        className="flex min-h-tap items-center gap-3 py-2"
      >
        <span
          aria-hidden
          className="h-8 w-1.5 shrink-0 rounded-full"
          style={{ background: color }}
        />
        {createElement(getIcon(iconName), {
          'aria-hidden': true,
          className: 'size-5 shrink-0',
          strokeWidth: 1.8,
        })}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="break-words">{name}</span>
            <span className="text-amount whitespace-nowrap tabular-nums">
              {formatMoney(amount)}원
            </span>
          </span>
          <span className="flex flex-wrap justify-between gap-x-3 text-caption text-ink-muted tabular-nums">
            <span>{share}%</span>
            {budget !== undefined && (
              <span
                className={cn(
                  percent >= 80 && 'text-warning',
                  amount > budget && 'text-expense',
                )}
              >
                {amount > budget
                  ? `예산보다 ${formatMoney(amount - budget)}원 더 썼어요`
                  : `예산 ${formatMoney(budget)}원의 ${percent}%`}
              </span>
            )}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-ink-muted big-text:hidden"
        />
      </Link>
    </li>
  )
}
