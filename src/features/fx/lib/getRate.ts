import { addDays } from 'date-fns'
import { db } from '@/db/db'
import { toDate, toDateString } from '@/domain/date'
import type { CurrencyCode, DateString, FxRate } from '@/domain/model'
import { fetchRate } from './fetchRate'

export interface AppliedRate {
  rate: string
  /** 실제 고시일 */
  rateDate: DateString
  rateSource: 'api' | 'manual'
  needsCheck?: boolean
}

const REFRESH_MS = 60 * 60 * 1000

/**
 * 고시일이 조회일과 같으면 더 바뀌지 않는다.
 * 다르면 휴일이거나 아직 고시 전이므로, 이틀이 지나 조회한 값이 아니면 한 시간마다 다시 묻는다.
 */
function isFresh({ date, rateDate, fetchedAt }: FxRate): boolean {
  return (
    rateDate === date ||
    fetchedAt >= addDays(toDate(date), 2).getTime() ||
    Date.now() - fetchedAt < REFRESH_MS
  )
}

const toApplied = ({ rate, rateDate }: FxRate): AppliedRate => ({
  rate,
  rateDate,
  rateSource: 'api',
})

/**
 * 거래일의 원화 환율. 저장된 값 → API → 가장 가까운 저장된 값 순으로 찾는다.
 * 아직 오지 않은 날은 오늘 환율을 쓴다. 쓸 수 있는 환율이 없으면 null
 */
export async function getRate(
  date: DateString,
  base: CurrencyCode,
): Promise<AppliedRate | null> {
  const today = toDateString(new Date())
  const lookupDate = date > today ? today : date
  const cached = await db.fxRates.get([lookupDate, base, 'KRW'])
  if (cached && isFresh(cached)) return toApplied(cached)

  try {
    const fetched = await fetchRate(lookupDate, base)
    await db.fxRates.put(fetched)
    return toApplied(fetched)
  } catch {
    const fallback = cached ?? (await findNearest(lookupDate, base))
    return fallback ? { ...toApplied(fallback), needsCheck: true } : null
  }
}

async function findNearest(date: DateString, base: CurrencyCode) {
  const rates = await db.fxRates.where('base').equals(base).toArray()
  const distance = (rate: FxRate) =>
    Math.abs(toDate(rate.rateDate).getTime() - toDate(date).getTime())
  return rates.sort((a, b) => distance(a) - distance(b)).at(0)
}
