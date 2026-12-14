import { beforeEach, expect, it } from 'vitest'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import { createSeedData } from '@/db/seed'
import { calculateBalances } from '@/domain/balance'
import { makeTemplate, makeTransaction } from '@/domain/testing'
import {
  adjustBalance,
  createAccount,
  deleteAccount,
} from './accountRepository'

const today = '2026-12-14'
const [cash, bank] = createSeedData().accounts

beforeEach(resetDatabase)

async function getBalance(id: string) {
  const accounts = await db.accounts.toArray()
  const transactions = await db.transactions.toArray()
  return calculateBalances(accounts, transactions, today).get(id)
}

it('실제 잔액에 맞추고 되돌린다', async () => {
  await db.transactions.add(
    makeTransaction({ accountId: cash.id, amount: 3_000 }),
  )
  const undo = await adjustBalance(cash.id, 10_000, today)
  expect(await getBalance(cash.id)).toBe(10_000)
  expect(await adjustBalance(cash.id, 10_000, today)).toBeUndefined()
  await undo?.()
  expect(await getBalance(cash.id)).toBe(-3_000)
})

it('새 카드의 아이콘은 종류를 따르고 잔액은 그대로 저장한다', async () => {
  const card = (await db.accountGroups.toArray()).find((g) => g.type === 'card')
  await createAccount(
    {
      groupId: card?.id ?? '',
      name: '새 카드',
      includeInTotal: true,
      isHidden: false,
    },
    -50_000,
  )
  const saved = (await db.accounts.toArray()).find((a) => a.name === '새 카드')
  expect(saved).toMatchObject({ icon: 'credit-card', initialBalance: -50_000 })
})

it('쓰고 있는 계좌와 마지막 계좌는 지우지 못한다', async () => {
  await db.favorites.add({
    ...createEntity(),
    order: 0,
    template: makeTemplate({ accountId: cash.id }),
  })
  await expect(deleteAccount(cash.id)).rejects.toThrow(/빠른 입력/)
  await deleteAccount(bank.id)
  await expect(deleteAccount(cash.id)).rejects.toThrow(/하나는/)
})
