import type { EntryDraft } from './entryDraft'

/**
 * 저장하지 않고 닫은 새 내역. 실수로 닫아도 다시 열면 이어서 적는다.
 * 앱을 새로 열면 사라진다(메모리에만 둔다).
 */
let kept: EntryDraft | undefined

export const takeKeptDraft = () => kept

export function keepDraft(draft: EntryDraft | undefined) {
  kept = draft && isDirty(draft) ? draft : undefined
}

/** 날짜·계좌처럼 기본값으로 채운 것 말고 사용자가 적은 것이 있는지 */
export const isDirty = (draft: EntryDraft) =>
  Boolean(
    draft.expression ||
    draft.content.trim() ||
    draft.memo.trim() ||
    draft.tags.trim() ||
    draft.fee,
  )
