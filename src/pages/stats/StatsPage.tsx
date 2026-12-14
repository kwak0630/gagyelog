import { PageHeader } from '@/components/common/PageHeader'
import { SegmentedControl } from '@/components/common/SegmentedControl'
import { SummaryCard } from '@/components/common/SummaryCard'
import { formatMoney } from '@/domain/money'
import type { StatsUnit } from '@/domain/stats'
import { useUiStore } from '@/stores/uiStore'
import { CategoryComparisonCard } from './CategoryComparisonCard'
import { CategoryShare } from './CategoryShare'
import { ExpenseBars } from './ExpenseBars'
import type { Stats } from './statsSummary'
import { useStats } from './useStats'

const UNITS: { value: StatsUnit; label: string }[] = [
  { value: 'week', label: '주' },
  { value: 'month', label: '월' },
  { value: 'year', label: '연' },
]
const TEXTS: Record<
  StatsUnit,
  { bars: string; current: string; average: (count: number) => string }
> = {
  week: {
    bars: '주별 지출',
    current: '이번 주',
    average: (count) => `지난 ${count}주 평균`,
  },
  month: {
    bars: '월별 지출',
    current: '이번 달',
    average: (count) => `지난 ${count}개월 평균`,
  },
  year: {
    bars: '연도별 지출',
    current: '올해',
    average: (count) => `지난 ${count}년 평균`,
  },
}

export function StatsPage() {
  const { unit, start } = useUiStore((state) => state.stats)
  const setStats = useUiStore((state) => state.setStats)
  const data = useStats(unit, start)

  return (
    <div className="space-y-4">
      <PageHeader title="통계">
        <div className="w-36">
          <SegmentedControl
            label="기간"
            options={UNITS}
            value={unit}
            onChange={(next) => setStats({ unit: next })}
          />
        </div>
      </PageHeader>
      {data && (
        <>
          <ExpenseSummary unit={data.unit} stats={data.stats} />
          <ExpenseBars
            title={TEXTS[data.unit].bars}
            stats={data.stats}
            onSelect={(next) => setStats({ unit: data.unit, start: next })}
          />
          <CategoryShare
            categories={data.stats.categories}
            total={data.stats.selected.expense}
            range={data.stats.selected}
          />
          <CategoryComparisonCard
            unit={data.unit}
            comparison={data.stats.comparison}
          />
        </>
      )}
    </div>
  )
}

function ExpenseSummary({ unit, stats }: { unit: StatsUnit; stats: Stats }) {
  const { selected, projected, average, averageCount } = stats
  const text = TEXTS[unit]
  const isProjected = selected.isCurrent && projected !== undefined
  const amount = isProjected ? projected : selected.expense
  const name = selected.isCurrent ? text.current : selected.name

  return (
    <SummaryCard
      label={isProjected ? `지금 속도면 ${name} 예상 지출` : `${name} 지출`}
      amount={amount}
      meta={[
        ...(isProjected
          ? [`지금까지 ${formatMoney(selected.expense)}원 썼어요`]
          : []),
        getAverageMessage(),
      ]}
    />
  )

  function getAverageMessage(): string {
    if (selected.isCurrent && !isProjected) {
      return '며칠 더 적으면 예상 지출을 알려 드릴게요'
    }
    if (average === undefined) return '기록이 더 쌓이면 평균과 견줘 드릴게요'
    const difference = amount - average
    const label = text.average(averageCount)
    if (difference === 0) return `${label}과 같아요`
    return `${label}보다 ${formatMoney(Math.abs(difference))}원 ${difference > 0 ? '많아요' : '적어요'}`
  }
}
