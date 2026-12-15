import { formatDay, WEEKDAYS } from '@/domain/date'
import type { DateString } from '@/domain/model'
import {
  formatCompactMoney,
  formatMoney,
  formatTransactionAmount,
} from '@/domain/money'
import type { Period } from '@/domain/period'
import { DayCard, type EntryDay } from '@/features/transaction'
import { cn } from '@/lib/utils'
import { getCalendarCells, type LedgerMonth } from './ledgerMonth'

interface LedgerCalendarProps {
  ledger: LedgerMonth
  period: Period
  weekStart: 0 | 1
  today: DateString
  selected?: DateString
  onSelect: (date: DateString) => void
}

export function LedgerCalendar({
  ledger,
  period,
  weekStart,
  today,
  selected,
  onSelect,
}: LedgerCalendarProps) {
  const selectedDay = selected && ledger.byDate.get(selected)
  return (
    <div className="space-y-4">
      <section
        aria-label={`${Number(period.month.slice(5))}월 달력`}
        className="rounded-lg bg-surface px-1.5 py-3 pt-4"
      >
        <div
          aria-hidden
          className="grid grid-cols-7 pb-1 text-center text-caption text-ink-muted"
        >
          {WEEKDAYS.map((_, index) => {
            const name = WEEKDAYS[(index + weekStart) % 7]
            return <span key={name}>{name}</span>
          })}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5">
          {getCalendarCells(period, weekStart).map((date, index) =>
            date ? (
              <DayCell
                key={date}
                date={date}
                day={ledger.byDate.get(date)}
                showsMonth={date === period.start || date.endsWith('-01')}
                today={today}
                isSelected={date === selected}
                onSelect={onSelect}
              />
            ) : (
              <span key={index} />
            ),
          )}
        </div>
      </section>

      {selectedDay ? (
        <DayCard day={selectedDay} today={today} />
      ) : (
        <section className="rounded-lg bg-surface p-4">
          {selected && (
            <h2 className="mb-1 font-semibold">{formatDay(selected, today)}</h2>
          )}
          <p className="text-ink-muted">
            {selected
              ? '적은 내역이 없어요.'
              : '날짜를 누르면 그날 내역이 보여요.'}
          </p>
        </section>
      )}
    </div>
  )
}

interface DayCellProps {
  date: DateString
  day?: EntryDay
  /** 달이 바뀌는 날은 '12/1'로 보여준다. */
  showsMonth: boolean
  today: DateString
  isSelected: boolean
  onSelect: (date: DateString) => void
}

function DayCell({
  date,
  day,
  showsMonth,
  today,
  isSelected,
  onSelect,
}: DayCellProps) {
  const { income = 0, expense = 0 } = day ?? {}
  const [, month, dayOfMonth] = date.split('-').map(Number)
  const isToday = date === today
  const isFuture = date > today
  const label = [
    formatDay(date, today),
    isFuture && day && '예정',
    expense > 0 && `지출 ${formatMoney(expense)}원`,
    expense < 0 && `환불 ${formatMoney(-expense)}원`,
    income !== 0 && `수입 ${formatMoney(income)}원`,
    day && !expense && !income && `내역 ${day.rows.length}건`,
  ]

  return (
    <button
      type="button"
      aria-label={label.filter(Boolean).join(', ')}
      aria-pressed={isSelected}
      aria-current={isToday ? 'date' : undefined}
      onClick={() => onSelect(date)}
      className={cn(
        'flex min-h-15 min-w-0 flex-col items-center gap-px rounded-md pt-2 pb-0.5',
        isSelected && 'bg-surface-muted',
      )}
    >
      <span
        className={cn(
          'grid h-6 min-w-6 place-items-center rounded-full text-[min(0.8125rem,3.8vw)] whitespace-nowrap tabular-nums',
          isFuture && 'text-ink-muted',
          isToday && 'bg-primary font-semibold text-primary-ink',
        )}
      >
        {showsMonth && !isToday ? `${month}/${dayOfMonth}` : dayOfMonth}
      </span>
      {expense !== 0 && (
        <span
          className={cn(
            cellAmountClass,
            'text-expense',
            isFuture && 'border-b border-dashed border-current',
          )}
        >
          {formatCompact('expense', expense)}
        </span>
      )}
      {income !== 0 && (
        <span
          className={cn(
            cellAmountClass,
            'text-income big-text:hidden',
            isFuture && 'border-b border-dashed border-current',
          )}
        >
          {formatCompact('income', income)}
        </span>
      )}
      {/* 이체만 있는 날 */}
      {day && expense === 0 && income === 0 && (
        <span className="mt-1 size-1 rounded-full bg-transfer" />
      )}
    </button>
  )
}

// 칸 너비가 화면 너비에 묶여 있어 글자도 화면 너비를 넘지 않게 한다.
const cellAmountClass =
  'text-[min(0.6875rem,3.2vw)] leading-tight whitespace-nowrap tabular-nums tracking-tight'

function formatCompact(kind: 'income' | 'expense', amount: number): string {
  const compact = formatCompactMoney(Math.abs(amount))
  return formatTransactionAmount(kind, amount).charAt(0) + compact
}
