import type { CurrencyCode, DateString, FxRate } from '@/domain/model'

// v2는 하루에도 값이 바뀌고 주말에 주말 날짜로 답한다.
// v1은 유럽중앙은행 고시 환율만 쓰고, 휴일이면 직전 영업일의 값과 날짜를 돌려준다.
const API_URL = 'https://api.frankfurter.dev/v1'
const TIMEOUT_MS = 8_000

export async function fetchRate(
  date: DateString,
  base: CurrencyCode,
): Promise<FxRate> {
  const response = await fetch(`${API_URL}/${date}?base=${base}&symbols=KRW`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`환율 조회 실패: ${response.status}`)
  const body: unknown = await response.json()
  const { rateDate, rate } = parseResponse(body)
  return {
    date,
    base,
    quote: 'KRW',
    rate,
    rateDate,
    source: 'api',
    fetchedAt: Date.now(),
  }
}

function parseResponse(body: unknown) {
  const { date, rates } = (body ?? {}) as {
    date?: unknown
    rates?: { KRW?: unknown }
  }
  // 숫자를 그대로 글자로 바꾸면 응답에 적힌 값이 유지된다.
  const rate = String(rates?.KRW)
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d+(\.\d+)?$/.test(rate) ||
    Number(rate) === 0
  ) {
    throw new Error('환율 응답 형식이 예상과 달라요.')
  }
  return { rateDate: date, rate }
}
