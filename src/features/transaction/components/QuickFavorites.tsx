import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '@/db/db'
import type { Favorite } from '@/domain/model'
import { showToast, showUndoToast } from '@/lib/toast'
import { getFavorites, recordFavorite } from '../lib/favoriteRepository'
import { getTemplateAmount, getTemplateTitle } from '../lib/templateText'

/** 누르면 바로 적는 즐겨찾기. 없으면 아무것도 그리지 않는다. */
export function QuickFavorites() {
  const [isSaving, setSaving] = useState(false)
  const data = useLiveQuery(async () => ({
    favorites: await getFavorites(),
    categories: await db.categories.toArray(),
  }))
  if (!data || data.favorites.length === 0) return null
  const { favorites, categories } = data

  async function record(favorite: Favorite, title: string) {
    if (isSaving) return
    setSaving(true)
    try {
      showUndoToast(`${title} 내역을 적었어요.`, await recordFavorite(favorite))
    } catch {
      showToast('적지 못했어요. 잠시 뒤 다시 해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ul aria-label="빠른 입력" className="flex gap-2 overflow-x-auto py-1">
      {favorites.map((favorite) => {
        const title = getTemplateTitle(favorite.template, categories)
        return (
          <li key={favorite.id} className="shrink-0">
            <button
              type="button"
              onClick={() => void record(favorite, title)}
              className="min-h-tap rounded-full bg-surface px-4 text-label"
            >
              {title}{' '}
              <span className="text-ink-muted tabular-nums">
                {getTemplateAmount(favorite.template)}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
