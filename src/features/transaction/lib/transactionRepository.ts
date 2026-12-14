import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import type { Transaction } from '@/domain/model'
import type { TransactionInput } from './entryDraft'

/** 되돌리는 함수를 돌려준다. */
type Undo = () => Promise<void>

export async function createTransaction(
  input: TransactionInput,
): Promise<Undo> {
  const transaction: Transaction = { ...createEntity(), ...input }
  await db.transactions.add(transaction)
  // 방금 잘못 적은 거래라 휴지통에 남기지 않고 지운다.
  return () => db.transactions.delete(transaction.id)
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Undo> {
  return replace(id, (previous) => ({ ...previous, ...input }))
}

/** 휴지통으로 옮긴다. */
export async function deleteTransaction(id: string): Promise<Undo> {
  return replace(id, (previous) => ({ ...previous, deletedAt: Date.now() }))
}

function replace(
  id: string,
  change: (previous: Transaction) => Transaction,
): Promise<Undo> {
  return db.transaction('rw', db.transactions, async () => {
    const previous = await db.transactions.get(id)
    if (!previous) throw new Error('이미 없는 내역이에요.')
    await db.transactions.put({ ...change(previous), updatedAt: Date.now() })
    return async () => {
      await db.transactions.put({ ...previous, updatedAt: Date.now() })
    }
  })
}
