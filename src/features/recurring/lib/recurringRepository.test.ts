import { beforeEach, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import { resetDatabase } from '@/db/sampleData'
import { createSeedData } from '@/db/seed'
import type { TransactionTemplate } from '@/domain/model'
import {
  createRule,
  generateDueTransactions,
  getNextDate,
  stopRule,
  updateRule,
} from './recurringRepository'

const [cash] = createSeedData().accounts
const template: TransactionTemplate = {
  kind: 'expense',
  amount: 10_000,
  accountId: cash.id,
  content: '구독',
  memo: '',
  tagIds: [],
  photoIds: [],
}

async function getRule(id: string) {
  const rule = await db.recurringRules.get(id)
  if (!rule) throw new Error('규칙이 없어요.')
  return rule
}

beforeEach(resetDatabase)

it('결제일이 된 것만 만들고, 동시에 여러 번 불러도 겹치지 않는다', async () => {
  await createRule(template, 'monthly', '2026-10-31')
  const counts = await Promise.all([
    generateDueTransactions('2026-12-14'),
    generateDueTransactions('2026-12-14'),
  ])
  expect(counts.sort()).toEqual([0, 2])
  expect(await generateDueTransactions('2026-12-14')).toBe(0)
  const dates = (await db.transactions.toArray()).map(({ date }) => date)
  expect(dates.sort()).toEqual(['2026-10-31', '2026-11-30'])

  expect(await generateDueTransactions('2026-12-31')).toBe(1)
})

it('외화는 결제일마다 그날 환율로 원화를 계산한다', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const date = url.match(/\d{4}-\d{2}-\d{2}/)?.[0]
      const rate = date === '2026-11-10' ? 1300 : 1400
      return Response.json({ date, rates: { KRW: rate } })
    }),
  )
  await createRule(
    {
      ...template,
      fx: {
        currency: 'USD',
        originalAmount: 1000,
        rate: '1000',
        rateDate: '2026-11-01',
        rateSource: 'api',
        status: 'confirmed',
      },
    },
    'monthly',
    '2026-11-10',
  )
  await generateDueTransactions('2026-12-14')
  const rows = await db.transactions.orderBy('date').toArray()
  expect(rows.map(({ amount, fx }) => [amount, fx?.rate])).toEqual([
    [13_000, '1300'],
    [14_000, '1400'],
  ])
})

it('내용만 고치면 31일 주기를 지키고, 날짜를 바꾸면 그날부터 다시 센다', async () => {
  const { id } = await createRule(
    template,
    'monthly',
    '2027-01-31',
    '2027-01-31',
  )
  expect(getNextDate(await getRule(id))).toBe('2027-02-28')

  await updateRule(
    await getRule(id),
    { ...template, amount: 12_000 },
    'monthly',
    '2027-02-28',
  )
  expect(await getRule(id)).toMatchObject({
    dayOfMonth: 31,
    template: { amount: 12_000 },
  })

  await updateRule(await getRule(id), template, 'monthly', '2027-02-10')
  expect(getNextDate(await getRule(id))).toBe('2027-02-10')
  expect((await getRule(id)).dayOfMonth).toBe(10)
})

it('그만둔 반복은 만들지 않고, 되돌리면 다시 만든다', async () => {
  const { id } = await createRule(template, 'daily', '2026-12-14')
  const undo = await stopRule(id)
  expect(await generateDueTransactions('2026-12-14')).toBe(0)
  await undo()
  expect(await generateDueTransactions('2026-12-14')).toBe(1)
})
