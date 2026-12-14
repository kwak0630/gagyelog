import { subDays } from 'date-fns'
import { beforeEach, expect, it } from 'vitest'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import { createSeedData } from '@/db/seed'
import { toDateString } from '@/domain/date'
import { makeTemplate, makeTransaction } from '@/domain/testing'
import { generateDueTransactions } from '@/features/recurring'
import { emptyTrash, purgeExpired, restoreFromTrash } from './trashRepository'

const now = Date.now()
const daysAgo = (days: number) => subDays(now, days).getTime()

beforeEach(async () => {
  await resetDatabase()
  await db.transactions.bulkAdd([
    makeTransaction({ id: 'alive' }),
    makeTransaction({ id: 'recent', deletedAt: daysAgo(29) }),
    makeTransaction({ id: 'old', deletedAt: daysAgo(31) }),
  ])
})

const getIds = async () => (await db.transactions.toArray()).map((t) => t.id)

it('30일이 지난 것만 완전히 지운다', async () => {
  await purgeExpired(now)
  expect(await getIds()).toEqual(['alive', 'recent'])
})

it('비워도 지우지 않은 내역과 계좌는 남는다', async () => {
  const [cash] = createSeedData().accounts
  await db.accounts.update(cash.id, { deletedAt: daysAgo(100) })
  await emptyTrash()
  expect(await getIds()).toEqual(['alive'])
  expect(await db.accounts.get(cash.id)).toBeDefined()
})

it('되살린 반복 거래는 그만둔 동안의 결제를 몰아서 적지 않는다', async () => {
  const entity = createEntity()
  await db.recurringRules.add({
    ...entity,
    deletedAt: now,
    template: makeTemplate({ amount: 100 }),
    freq: 'daily',
    interval: 1,
    startDate: '2026-01-01',
    lastGeneratedDate: '2026-01-10',
  })
  await restoreFromTrash('rule', entity.id)
  expect(await generateDueTransactions(toDateString(new Date()))).toBe(1)
})
