import { db } from '@/db/db'
import type { CurrencyCode } from '@/domain/model'

/** 저장된 것 중 통화별로 고시일이 가장 늦은 원화 환율 */
export async function getLatestRates(): Promise<Map<CurrencyCode, string>> {
  const rates = await db.fxRates.toArray()
  return new Map(
    rates
      .sort((a, b) => a.rateDate.localeCompare(b.rateDate))
      .map(({ base, rate }) => [base, rate]),
  )
}
