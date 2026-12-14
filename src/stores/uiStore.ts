import { create } from 'zustand'

/** 무엇을 적거나 고칠지 */
export type EntrySheetTarget =
  | { type: 'new' }
  | { type: 'transaction'; id: string }
  | { type: 'rule'; id: string }

interface EntrySheetState {
  isOpen: boolean
  target: EntrySheetTarget
  /** 열 때마다 바뀌어 입력값을 새로 시작하게 한다. */
  session: number
}

interface UiState {
  entrySheet: EntrySheetState
  openEntrySheet: (target?: EntrySheetTarget) => void
  closeEntrySheet: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  entrySheet: { isOpen: false, target: { type: 'new' }, session: 0 },
  openEntrySheet: (target = { type: 'new' }) =>
    set(({ entrySheet }) => ({
      entrySheet: {
        isOpen: true,
        target,
        session: entrySheet.session + 1,
      },
    })),
  // 닫히는 동안 내용이 사라지지 않도록 나머지 값은 둔다.
  closeEntrySheet: () =>
    set(({ entrySheet }) => ({ entrySheet: { ...entrySheet, isOpen: false } })),
}))
