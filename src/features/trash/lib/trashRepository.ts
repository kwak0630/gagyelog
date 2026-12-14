import { subDays } from 'date-fns'
import { db } from '@/db/db'
import { updateWithUndo, type Undo } from '@/db/undo'
import { toDateString } from '@/domain/date'
import type { Entity } from '@/domain/model'

export const TRASH_DAYS = 30

// 지운 계좌와 분류는 남아 있는 내역이 이름을 보여줄 때 쓰므로 완전히 지우지 않는다.
const purgeableTables = [
  db.transactions,
  db.recurringRules,
  db.favorites,
] as const

/** 휴지통에 담은 지 30일이 지난 것을 완전히 지운다. */
export async function purgeExpired(now = Date.now()): Promise<void> {
  const limit = subDays(now, TRASH_DAYS).getTime()
  await purge(({ deletedAt }) => deletedAt !== undefined && deletedAt < limit)
}

export const emptyTrash = (): Promise<void> =>
  purge(({ deletedAt }) => deletedAt !== undefined)

async function purge(shouldDelete: (entity: Entity) => boolean) {
  await db.transaction('rw', [...purgeableTables], async () => {
    await db.transactions.filter(shouldDelete).delete()
    await db.recurringRules.filter(shouldDelete).delete()
    await db.favorites.filter(shouldDelete).delete()
  })
}

export type TrashType =
  'transaction' | 'rule' | 'favorite' | 'account' | 'category'

export function restoreFromTrash(type: TrashType, id: string): Promise<Undo> {
  const patch = { deletedAt: undefined }
  switch (type) {
    case 'transaction':
      return updateWithUndo(db.transactions, id, patch)
    case 'favorite':
      return updateWithUndo(db.favorites, id, patch)
    case 'account':
      return updateWithUndo(db.accounts, id, patch)
    case 'category':
      return updateWithUndo(db.categories, id, patch)
    case 'rule':
      return restoreRule(id)
  }
}

/** 그만둔 동안의 결제가 한꺼번에 적히지 않게 어제까지는 적은 것으로 둔다. */
async function restoreRule(id: string): Promise<Undo> {
  const rule = await db.recurringRules.get(id)
  const yesterday = toDateString(subDays(new Date(), 1))
  const last = rule?.lastGeneratedDate ?? ''
  return updateWithUndo(db.recurringRules, id, {
    deletedAt: undefined,
    lastGeneratedDate: last > yesterday ? last : yesterday,
  })
}
