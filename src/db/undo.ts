import type { Table, UpdateSpec } from 'dexie'
import type { Entity } from '@/domain/model'

/** 방금 한 일을 되돌리는 함수 */
export type Undo = () => Promise<void>

type Entities<T extends Entity> = Table<T, string, T>

export async function addWithUndo<T extends Entity>(
  table: Entities<T>,
  entity: T,
): Promise<Undo> {
  await table.add(entity)
  // 방금 잘못 만든 것이라 휴지통에 남기지 않고 지운다.
  return () => table.delete(entity.id)
}

/** 바꿀 값만 넘긴다. undefined인 값은 지워진다. */
export function updateWithUndo<T extends Entity>(
  table: Entities<T>,
  id: string,
  patch: Partial<T>,
): Promise<Undo> {
  return table.db.transaction('rw', table, async () => {
    const previous = await table.get(id)
    if (!previous) throw new Error('이미 없는 항목이에요.')
    await table.update(id, {
      ...patch,
      updatedAt: Date.now(),
    } as unknown as UpdateSpec<T>)
    return async () => {
      await table.put({ ...previous, updatedAt: Date.now() })
    }
  })
}

/** 휴지통으로 옮긴다. */
export const trashWithUndo = <T extends Entity>(
  table: Entities<T>,
  id: string,
): Promise<Undo> =>
  updateWithUndo(table, id, { deletedAt: Date.now() } as Partial<T>)
