import { useLiveQuery } from 'dexie-react-hooks'
import { X } from 'lucide-react'
import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import {
  byLatest,
  createEntryRowBuilder,
  DayCard,
  formatTotals,
  groupByDay,
  loadEntryRowSources,
} from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { searchTransactions } from './searchTransactions'

const DAYS_PER_PAGE = 30

export function SearchPage() {
  const today = useToday()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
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
      {/* 브라우저 기본 지우기 버튼은 모양이 제각각이라 숨기고 시트 닫기 버튼과 같은 X를 둔다. */}
      <div className="relative">
        <input
          ref={inputRef}
          type="search"
          aria-label="찾을 말"
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          placeholder="내용, 분류, 금액, #태그"
          className="h-button w-full rounded-button bg-surface pr-12 pl-4 text-body placeholder:text-ink-muted focus-visible:focus-ring-input [&::-webkit-search-cancel-button]:appearance-none"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(DAYS_PER_PAGE)
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="지우기"
            className="absolute inset-y-0 right-0 grid w-tap place-items-center rounded-md text-ink-muted"
            onClick={() => {
              setQuery('')
              setLimit(DAYS_PER_PAGE)
              inputRef.current?.focus()
            }}
          >
            <X aria-hidden className="size-5" />
          </button>
        )}
      </div>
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
