import { format } from 'date-fns'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { addWithUndo, trashWithUndo, type Undo } from '@/db/undo'
import { toDateString } from '@/domain/date'
import type { Favorite, TransactionTemplate } from '@/domain/model'
import { revalueTemplate } from '@/features/fx'

export function addFavorite(template: TransactionTemplate): Promise<Undo> {
  const entity = createEntity()
  return addWithUndo(db.favorites, {
    ...entity,
    template,
    // 새로 만든 것이 뒤로 간다.
    order: entity.createdAt,
  })
}

export const removeFavorite = (id: string): Promise<Undo> =>
  trashWithUndo(db.favorites, id)

/** 즐겨찾기를 지금 쓴 거래로 적는다. 외화는 오늘 환율로 다시 계산한다. */
export async function recordFavorite({
  id,
  template,
}: Favorite): Promise<Undo> {
  const now = new Date()
  const date = toDateString(now)
  return addWithUndo(db.transactions, {
    ...createEntity(),
    ...(await revalueTemplate(template, date)),
    date,
    time: format(now, 'HH:mm'),
    source: 'favorite',
    sourceRefId: id,
  })
}

export async function getFavorites(): Promise<Favorite[]> {
  const favorites = await db.favorites.toArray()
  return favorites
    .filter(({ deletedAt }) => !deletedAt)
    .sort((a, b) => a.order - b.order)
}
