import { create } from 'zustand'

interface EntrySheetState {
  isOpen: boolean
  /** 있으면 수정, 없으면 새로 적기 */
  transactionId?: string
  /** 열 때마다 바뀌어 입력값을 새로 시작하게 한다. */
  session: number
}

interface UiState {
  entrySheet: EntrySheetState
  openEntrySheet: (transactionId?: string) => void
  closeEntrySheet: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  entrySheet: { isOpen: false, session: 0 },
  openEntrySheet: (transactionId) =>
    set(({ entrySheet }) => ({
      entrySheet: {
        isOpen: true,
        transactionId,
        session: entrySheet.session + 1,
      },
    })),
  // 닫히는 동안 내용이 사라지지 않도록 나머지 값은 둔다.
  closeEntrySheet: () =>
    set(({ entrySheet }) => ({ entrySheet: { ...entrySheet, isOpen: false } })),
}))
