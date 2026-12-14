import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { PROFILE_ID, SETTINGS_ID } from '@/db/seed'
import { getPeriodContaining } from '@/domain/period'
import { useToday } from '@/lib/useToday'
import { buildHomeSummary, getUpcomingEnd } from './homeSummary'

/** DB가 바뀌면 다시 계산한다. 처음 읽는 동안은 undefined */
export function useHome() {
  const today = useToday()
  return useLiveQuery(async () => {
    const settings = await db.settings.get(SETTINGS_ID)
    const monthStartDay = settings?.monthStartDay ?? 1
    const period = getPeriodContaining(today, monthStartDay)
    const until = [period.end, getUpcomingEnd(today)].sort()[1]

    const [
      profile,
      accounts,
      categories,
      transactions,
      rules,
      budgets,
      fxRates,
    ] = await Promise.all([
      db.profiles.get(PROFILE_ID),
      db.accounts.toArray(),
      db.categories.toArray(),
      db.transactions
        .where('date')
        .between(period.start, until, true, true)
        .toArray(),
      db.recurringRules.toArray(),
      db.budgets.toArray(),
      db.fxRates.toArray(),
    ])

    const latestRates = new Map(
      fxRates
        .sort((a, b) => a.rateDate.localeCompare(b.rateDate))
        .map(({ base, rate }) => [base, rate]),
    )

    return {
      profileName: profile?.name,
      period,
      monthStartDay,
      summary: buildHomeSummary(
        { accounts, categories, transactions, rules, budgets, latestRates },
        period,
        today,
      ),
    }
  }, [today])
}
