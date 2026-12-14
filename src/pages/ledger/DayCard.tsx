import { ListCard } from '@/components/common/TransactionRow'
import { formatDay } from '@/domain/date'
import type { DateString } from '@/domain/model'
import { EntryRowItem } from '@/features/transaction'
import { formatTotals, type LedgerDay } from './ledgerMonth'

interface DayCardProps {
  day: LedgerDay
  today: DateString
}

export function DayCard({ day, today }: DayCardProps) {
  return (
    <ListCard title={formatDay(day.date, today)} aside={formatTotals(day)}>
      {day.rows.map((row) => (
        <EntryRowItem key={row.id} row={row} />
      ))}
    </ListCard>
  )
}
