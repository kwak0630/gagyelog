import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import {
  addWithUndo,
  trashWithUndo,
  updateWithUndo,
  type Undo,
} from '@/db/undo'
import type { Category } from '@/domain/model'

export type CategoryInput = Pick<Category, 'kind' | 'name' | 'icon' | 'color'>

/** 그대로 보여줄 수 있는 안내 */
export class CategoryError extends Error {}

/** 화면에 보이는 순서대로 */
export async function getCategories(
  kind: Category['kind'],
): Promise<Category[]> {
  const categories = await db.categories.where('kind').equals(kind).toArray()
  return categories
    .filter(({ deletedAt }) => !deletedAt)
    .sort((a, b) => a.order - b.order)
}

/** @param id 있으면 고치고 없으면 맨 뒤에 더한다. */
export async function saveCategory(
  input: CategoryInput,
  id?: string,
): Promise<Undo> {
  const siblings = await getCategories(input.kind)
  if (siblings.some((c) => c.id !== id && c.name === input.name)) {
    throw new CategoryError('같은 이름의 분류가 있어요.')
  }
  if (id) return updateWithUndo(db.categories, id, input)
  return addWithUndo(db.categories, {
    ...createEntity(),
    ...input,
    order: (siblings.at(-1)?.order ?? -1) + 1,
  })
}

/** 이미 적은 내역은 지운 분류의 이름을 그대로 보여준다. */
export const deleteCategory = (id: string): Promise<Undo> =>
  trashWithUndo(db.categories, id)

/** 한 칸 위(-1)나 아래(1)로 옮긴다. */
export async function moveCategory(
  { id, kind }: Category,
  step: -1 | 1,
): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const ids = (await getCategories(kind)).map((c) => c.id)
    const from = ids.indexOf(id)
    const to = from + step
    if (from < 0 || to < 0 || to >= ids.length) return
    ;[ids[from], ids[to]] = [ids[to], ids[from]]
    for (const [order, categoryId] of ids.entries()) {
      await db.categories.update(categoryId, { order, updatedAt: Date.now() })
    }
  })
}
