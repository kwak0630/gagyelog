import { useLiveQuery } from 'dexie-react-hooks'
import { useParams, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { db } from '@/db/db'
import { sumExpense } from '@/domain/budget'
import { formatMoney } from '@/domain/money'
import {
  byLatest,
  createEntryRowBuilder,
  DayCard,
  groupByDay,
  loadEntryRowSources,
} from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { getCategoryLabel, getExpenseKey } from './statsSummary'

/** 통계에서 고른 분류의 내역. 합계가 통계와 같도록 오늘까지만 센다. */
export function CategoryPage() {
  const { key = '' } = useParams()
  const [params] = useSearchParams()
  const start = params.get('start') ?? ''
  const end = params.get('end') ?? ''
  const today = useToday()
  const until = end < today ? end : today

  const data = useLiveQuery(async () => {
    const sources = await loadEntryRowSources()
    const transactions = (
      start && start <= until
        ? await db.transactions
            .where('date')
            .between(start, until, true, true)
            .toArray()
        : []
    )
      .filter((t) => !t.deletedAt && getExpenseKey(t) === key)
      .sort(byLatest)
    return {
      name: getCategoryLabel(key, sources.categories).name,
      count: transactions.length,
      total: sumExpense(transactions),
      days: groupByDay(
        transactions.map(createEntryRowBuilder(sources, today).fromTransaction),
      ),
    }
  }, [key, start, until, today])
  if (!data) return null

  const { name, count, total, days } = data
  return (
    <div className="space-y-4">
      <PageHeader title={name} backTo="/stats" />
      <p className="text-ink-muted tabular-nums">
        {count === 0
          ? '이 기간에는 내역이 없어요.'
          : `${[start, until].map((date) => date.replaceAll('-', '.')).join(' ~ ')} · ${count}건 · ${formatMoney(total)}원`}
      </p>
      {days.map((day) => (
        <DayCard key={day.date} day={day} today={today} />
      ))}
    </div>
  )
}
