import { addMonths, format } from 'date-fns'
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react'
import { Link } from 'react-router'
import { SegmentedControl } from '@/components/common/SegmentedControl'
import { toDate } from '@/domain/date'
import { formatMoney, formatTransactionAmount } from '@/domain/money'
import { formatPeriod } from '@/domain/period'
import { useUiStore, type LedgerView } from '@/stores/uiStore'
import { LedgerCalendar } from './LedgerCalendar'
import { LedgerList } from './LedgerList'
import type { LedgerMonth } from './ledgerMonth'
import { useLedgerMonth } from './useLedgerMonth'

const VIEWS: { value: LedgerView; label: string }[] = [
  { value: 'list', label: '목록' },
  { value: 'calendar', label: '달력' },
]
const iconButtonClass = 'grid size-tap shrink-0 place-items-center rounded-md'

export function LedgerPage() {
  const { view, month, date } = useUiStore((state) => state.ledger)
  const updateLedger = useUiStore((state) => state.updateLedger)
  const data = useLedgerMonth(month)
  const title = <title>가계부 · 가계log</title>
  if (!data) return title

  const { today, period, currentMonth, monthStartDay, weekStart, ledger } = data
  const [year, monthNumber] = period.month.split('-').map(Number)
  const isInPeriod = (day: string) => period.start <= day && day <= period.end
  const selected = [date, today].find((day) => day && isInPeriod(day))

  function moveMonth(step: number) {
    // 화면에 보이는 달이 아니라 마지막으로 고른 달에서 움직여 빠르게 눌러도 건너뛰지 않는다.
    const base = useUiStore.getState().ledger.month ?? currentMonth
    const next = format(addMonths(toDate(`${base}-01`), step), 'yyyy-MM')
    updateLedger({
      month: next === currentMonth ? undefined : next,
      date: undefined,
    })
  }

  return (
    <div className="space-y-3">
      {title}
      <header className="flex flex-wrap items-center justify-end gap-y-2 pt-2">
        <div className="mr-auto -ml-3 flex items-center">
          <button
            type="button"
            aria-label="이전 달"
            className={iconButtonClass}
            onClick={() => moveMonth(-1)}
          >
            <ChevronLeft aria-hidden className="size-5.5" />
          </button>
          <div aria-live="polite" className="text-center">
            <h1 className="text-title-lg whitespace-nowrap tabular-nums">
              <span className="sr-only">가계부 </span>
              {today.startsWith(String(year)) ? '' : `${year}년 `}
              {monthNumber}월
            </h1>
            {monthStartDay !== 1 && (
              <p className="text-caption text-ink-muted tabular-nums">
                {formatPeriod(period)}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="다음 달"
            className={iconButtonClass}
            onClick={() => moveMonth(1)}
          >
            <ChevronRight aria-hidden className="size-5.5" />
          </button>
        </div>
        {period.month !== currentMonth && (
          // 글자 버튼이면 헤더가 두 줄로 밀려 달을 넘길 때 화면이 흔들린다.
          <button
            type="button"
            aria-label="이번 달"
            className={iconButtonClass}
            onClick={() => updateLedger({ month: undefined, date: undefined })}
          >
            <RotateCcw aria-hidden className="size-5" strokeWidth={1.8} />
          </button>
        )}
        <Link
          to="/ledger/search"
          aria-label="내역 찾기"
          className={iconButtonClass}
        >
          <Search aria-hidden className="size-5.5" strokeWidth={1.8} />
        </Link>
        <div className="w-26">
          <SegmentedControl
            label="보기"
            options={VIEWS}
            value={view}
            onChange={(next) => updateLedger({ view: next })}
          />
        </div>
      </header>

      <TotalBar ledger={ledger} label={`${monthNumber}월 합계`} />

      {view === 'calendar' ? (
        <LedgerCalendar
          ledger={ledger}
          period={period}
          weekStart={weekStart}
          today={today}
          selected={selected}
          onSelect={(day) => updateLedger({ date: day })}
        />
      ) : (
        <LedgerList key={period.month} ledger={ledger} today={today} />
      )}
    </div>
  )
}

function TotalBar({ ledger, label }: { ledger: LedgerMonth; label: string }) {
  const { income, expense, scheduled } = ledger
  const totals = [
    { name: '수입', amount: formatTransactionAmount('income', income) },
    { name: '지출', amount: formatTransactionAmount('expense', expense) },
    {
      name: '합계',
      amount: formatTransactionAmount('income', income - expense),
    },
  ]
  return (
    <section
      aria-label={label}
      className="rounded-xl bg-primary px-5 py-3.5 text-primary-ink"
    >
      {/* 금액이 아주 길면 줄을 바꾸고, 큰글씨에서는 한 줄에 하나씩 보여준다. */}
      <dl className="flex flex-wrap justify-between gap-x-3 gap-y-1 big-text:flex-col">
        {totals.map(({ name, amount }) => (
          <div
            key={name}
            className="big-text:flex big-text:items-baseline big-text:justify-between"
          >
            <dt className="text-caption opacity-85">{name}</dt>
            <dd className="font-semibold tabular-nums">{amount}</dd>
          </div>
        ))}
      </dl>
      {scheduled.expense > 0 && (
        <p className="mt-2 border-t border-current/25 pt-2 text-caption tabular-nums">
          앞으로 예정된 지출이 {formatMoney(scheduled.expense)}원 있어요
        </p>
      )}
    </section>
  )
}
