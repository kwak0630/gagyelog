import type { Transaction } from '@/domain/model'
import type { EntryKind } from './entryDraft'

const MAX_SUGGESTIONS = 5

/** 전에 적은 내용 중 비슷한 것. 같은 내용은 가장 최근 거래만 남긴다. */
export function getSuggestions(
  /** 최근 거래부터 */
  history: readonly Transaction[],
  kind: EntryKind,
  query: string,
): Transaction[] {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return []
  const byContent = new Map<string, Transaction>()
  for (const transaction of history) {
    const { content, deletedAt } = transaction
    if (deletedAt || transaction.kind !== kind || byContent.has(content)) {
      continue
    }
    if (content.toLowerCase().includes(keyword)) {
      byContent.set(content, transaction)
    }
    if (byContent.size === MAX_SUGGESTIONS) break
  }
  return [...byContent.values()]
}
