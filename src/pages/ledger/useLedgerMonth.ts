import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { SETTINGS_ID } from '@/db/seed'
import type { MonthString } from '@/domain/model'
import { getPeriodContaining, getPeriodOfMonth } from '@/domain/period'
import { loadEntryRowSources } from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { buildLedgerMonth } from './ledgerMonth'

/** @param month 생략하면 이번 달 */
export function useLedgerMonth(month?: MonthString) {
  const today = useToday()
  return useLiveQuery(async () => {
    const settings = await db.settings.get(SETTINGS_ID)
    const monthStartDay = settings?.monthStartDay ?? 1
    const current = getPeriodContaining(today, monthStartDay)
    const period = month ? getPeriodOfMonth(month, monthStartDay) : current

    const [sources, transactions, rules] = await Promise.all([
      loadEntryRowSources(),
      db.transactions
        .where('date')
        .between(period.start, period.end, true, true)
        .toArray(),
      db.recurringRules.toArray(),
    ])
    return {
      today,
      period,
      currentMonth: current.month,
      monthStartDay,
      weekStart: settings?.weekStart ?? 0,
      ledger: buildLedgerMonth(
        { ...sources, transactions, rules },
        period,
        today,
      ),
    }
  }, [today, month])
}
