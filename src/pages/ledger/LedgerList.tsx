import type { DateString } from '@/domain/model'
import { EntryRowItem } from '@/features/transaction'
import { DayCard } from './DayCard'
import { formatTotals, type LedgerMonth } from './ledgerMonth'

interface LedgerListProps {
  ledger: LedgerMonth
  today: DateString
}

export function LedgerList({ ledger, today }: LedgerListProps) {
  const { days, scheduled } = ledger
  return (
    <div className="space-y-4">
      {scheduled.rows.length > 0 && (
        // 이미 쓴 내역이 있으면 접어 두어 최근 내역이 먼저 보이게 한다.
        <details
          open={days.length === 0}
          className="rounded-lg bg-surface px-4 py-1"
        >
          <summary className="min-h-tap cursor-pointer content-center">
            <span className="font-semibold">
              예정 {scheduled.rows.length}건
            </span>{' '}
            <span className="text-caption text-ink-muted tabular-nums">
              {formatTotals(scheduled)}
            </span>
          </summary>
          <ul aria-label="예정" className="divide-y divide-line">
            {scheduled.rows.map((row) => (
              <EntryRowItem key={row.id} row={row} showsDate />
            ))}
          </ul>
        </details>
      )}
      {days.map((day) => (
        <DayCard key={day.date} day={day} today={today} />
      ))}
      {days.length === 0 && (
        <p className="rounded-lg bg-surface p-4 text-ink-muted">
          이 달에는 적은 내역이 없어요.
        </p>
      )}
    </div>
  )
}
