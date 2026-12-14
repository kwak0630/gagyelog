import { create } from 'zustand'

interface UiState {
  isEntrySheetOpen: boolean
  setEntrySheetOpen: (isOpen: boolean) => void
}

export const useUiStore = create<UiState>()((set) => ({
  isEntrySheetOpen: false,
  setEntrySheetOpen: (isEntrySheetOpen) => set({ isEntrySheetOpen }),
}))
