import { useLiveQuery } from 'dexie-react-hooks'
import { useDeferredValue, useMemo, useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import {
  byLatest,
  createEntryRowBuilder,
  loadEntryRowSources,
} from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { DayCard } from './DayCard'
import { formatTotals, groupByDay } from './ledgerMonth'
import { searchTransactions } from './searchTransactions'

const DAYS_PER_PAGE = 30

export function SearchPage() {
  const today = useToday()
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(DAYS_PER_PAGE)
  // 내역이 많아도 글자 입력이 밀리지 않게 한다.
  const deferredQuery = useDeferredValue(query)
  const sources = useLiveQuery(async () => ({
    ...(await loadEntryRowSources()),
    transactions: (await db.transactions.toArray()).sort(byLatest),
  }))
  const rows = useMemo(
    () =>
      sources
        ? searchTransactions(sources, deferredQuery).map(
            createEntryRowBuilder(sources, today).fromTransaction,
          )
        : [],
    [sources, deferredQuery, today],
  )
  const [total] = groupByDay(rows.map((row) => ({ ...row, date: '' })))
  const days = groupByDay(rows)
  const hasQuery = deferredQuery.trim() !== ''

  return (
    <div className="space-y-4">
      <PageHeader title="내역 찾기" backTo="/ledger" />
      <input
        type="search"
        aria-label="찾을 말"
        autoFocus
        autoComplete="off"
        enterKeyHint="search"
        placeholder="내용, 분류, 금액, #태그"
        className="min-h-12 w-full rounded-md bg-surface px-4 text-body placeholder:text-ink-muted"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setLimit(DAYS_PER_PAGE)
        }}
      />
      <p role="status" className="text-label text-ink-muted tabular-nums">
        {!hasQuery
          ? '적어 둔 모든 내역에서 찾아요.'
          : sources &&
            (rows.length === 0
              ? '찾는 내역이 없어요.'
              : [`${rows.length}건`, formatTotals(total)]
                  .filter(Boolean)
                  .join(' · '))}
      </p>
      {days.slice(0, limit).map((day) => (
        <DayCard key={day.date} day={day} today={today} />
      ))}
      {days.length > limit && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setLimit(limit + DAYS_PER_PAGE)}
        >
          더 보기
        </Button>
      )}
    </div>
  )
}
