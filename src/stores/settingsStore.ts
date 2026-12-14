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

// 월 시작일 등 나머지 설정은 5단계에서 DB의 Settings와 함께 더한다.
export const useSettingsStore = create<SettingsState>()((set, get) => ({
  appearance: loadAppearance(),
  updateAppearance: (patch) => {
    const appearance = { ...get().appearance, ...patch }
    saveAppearance(appearance)
    set({ appearance })
  },
}))
