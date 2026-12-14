import { create } from 'zustand'
import {
  loadAppearance,
  saveAppearance,
  type Appearance,
} from '@/features/settings/lib/appearance'

interface SettingsState {
  appearance: Appearance
  updateAppearance: (patch: Partial<Appearance>) => void
}

// 화면 설정만 둔다. 월 시작일 등은 DB의 settings를 useLiveQuery로 읽는다.
export const useSettingsStore = create<SettingsState>()((set, get) => ({
  appearance: loadAppearance(),
  updateAppearance: (patch) => {
    const appearance = { ...get().appearance, ...patch }
    saveAppearance(appearance)
    set({ appearance })
  },
}))
