import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { SETTINGS_ID } from '@/db/seed'
import type { DateString } from '@/domain/model'
import type { StatsUnit } from '@/domain/stats'
import { loadEntryRowSources } from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { buildStats, getStatsWindow, type StatsQuery } from './statsSummary'

export function useStats(unit: StatsUnit, start?: DateString) {
  const today = useToday()
  return useLiveQuery(async () => {
    const settings = await db.settings.get(SETTINGS_ID)
    const query: StatsQuery = {
      unit,
      start,
      today,
      monthStartDay: settings?.monthStartDay ?? 1,
      weekStart: settings?.weekStart ?? 0,
    }
    const window = getStatsWindow(query)
    const [sources, first, transactions, rules, budgets] = await Promise.all([
      loadEntryRowSources(),
      db.transactions
        .orderBy('date')
        .filter(({ deletedAt }) => !deletedAt)
        .first(),
      db.transactions
        .where('date')
        .between(window.start, window.end, true, true)
        .toArray(),
      db.recurringRules.toArray(),
      db.budgets.toArray(),
    ])
    return {
      unit,
      today,
      stats: buildStats(
        { ...sources, firstDate: first?.date, transactions, rules, budgets },
        query,
      ),
    }
  }, [unit, start, today])
}
