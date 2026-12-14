import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import { resetDatabase } from '@/db/sampleData'
import { getRate } from './getRate'

const fetchMock = vi.fn<typeof fetch>()

const reply = (date: string, rate: unknown) =>
  fetchMock.mockImplementationOnce(async () =>
    Response.json({ amount: 1, base: 'USD', date, rates: { KRW: rate } }),
  )

beforeEach(async () => {
  await resetDatabase()
  fetchMock.mockReset().mockRejectedValue(new TypeError('offline'))
  vi.stubGlobal('fetch', fetchMock)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 14, 12) })
})
afterEach(() => vi.useRealTimers())

it('한 번 조회한 날짜는 다시 묻지 않는다', async () => {
  reply('2026-12-11', 1325.5)
  const expected = {
    rate: '1325.5',
    rateDate: '2026-12-11',
    rateSource: 'api',
  }
  expect(await getRate('2026-12-11', 'USD')).toEqual(expected)
  expect(await getRate('2026-12-11', 'USD')).toEqual(expected)
  expect(fetchMock).toHaveBeenCalledOnce()
  expect(fetchMock.mock.calls[0][0]).toBe(
    'https://api.frankfurter.dev/v1/2026-12-11?base=USD&symbols=KRW',
  )
})

it('아직 고시 전이면 직전 값을 쓰다가 나중에 다시 묻는다', async () => {
  reply('2026-12-11', 1325.5)
  await getRate('2026-12-14', 'USD')
  vi.setSystemTime(new Date(2026, 11, 14, 12, 30))
  await getRate('2026-12-14', 'USD')
  expect(fetchMock).toHaveBeenCalledOnce()

  vi.setSystemTime(new Date(2026, 11, 15, 9))
  reply('2026-12-14', 1330)
  expect((await getRate('2026-12-14', 'USD'))?.rate).toBe('1330')
})

it('오지 않은 날은 오늘 환율을 쓴다', async () => {
  reply('2026-12-14', 1330)
  await getRate('2027-01-15', 'USD')
  expect(fetchMock.mock.calls[0][0]).toContain('/2026-12-14?')
})

it('오프라인이면 가장 가까운 저장값을 쓰고 확인이 필요하다고 알린다', async () => {
  reply('2026-11-02', 1300)
  reply('2026-12-10', 1320)
  await getRate('2026-11-02', 'USD')
  await getRate('2026-12-10', 'USD')
  expect(await getRate('2026-12-13', 'USD')).toEqual({
    rate: '1320',
    rateDate: '2026-12-10',
    rateSource: 'api',
    needsCheck: true,
  })
  expect(await getRate('2026-12-13', 'JPY')).toBeNull()
})

it.each([[null], ['1325'.padEnd(30, 'x')], [0], [1e-9]])(
  '이상한 응답(%s)은 저장하지 않는다',
  async (rate) => {
    reply('2026-12-11', rate)
    expect(await getRate('2026-12-11', 'USD')).toBeNull()
    expect(await db.fxRates.count()).toBe(0)
  },
)
