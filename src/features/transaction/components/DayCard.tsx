import { ListCard } from '@/components/common/TransactionRow'
import { formatDay } from '@/domain/date'
import type { DateString } from '@/domain/model'
import { formatTotals, type EntryDay } from '../lib/entryDay'
import { EntryRowItem } from './EntryRowItem'

interface DayCardProps {
  day: EntryDay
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
