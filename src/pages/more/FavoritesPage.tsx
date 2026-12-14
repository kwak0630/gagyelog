import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import {
  getFavorites,
  getTemplateAmount,
  getTemplateTitle,
  removeFavorite,
} from '@/features/transaction'
import { showToast, showUndoToast } from '@/lib/toast'

export function FavoritesPage() {
  const data = useLiveQuery(async () => ({
    favorites: await getFavorites(),
    categories: await db.categories.toArray(),
  }))

  const remove = (id: string) =>
    removeFavorite(id).then(
      (undo) => showUndoToast('빠른 입력에서 뺐어요.', undo),
      () => showToast('빼지 못했어요.'),
    )

  return (
    <>
      <PageHeader title="빠른 입력" backTo="/more" />
      <p className="text-ink-muted">
        홈에서 한 번 누르면 바로 적혀요. 내역을 적을 때 ‘빠른 입력에
        추가할게요’를 고르면 늘어나요.
      </p>
      {data && data.favorites.length > 0 && (
        <ul
          aria-label="빠른 입력 목록"
          className="divide-y divide-line rounded-lg bg-surface px-4"
        >
          {data.favorites.map(({ id, template }) => {
            const title = getTemplateTitle(template, data.categories)
            return (
              <li key={id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{title}</span>
                  <span className="text-caption text-ink-muted tabular-nums">
                    {getTemplateAmount(template)}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  aria-label={`${title} 빼기`}
                  onClick={() => void remove(id)}
                >
                  빼기
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
