import { create } from 'zustand'
import { readLockConfig } from './lockConfig'

/** open: 열림 · covered: 다른 앱에 간 동안 화면만 가림 · locked: 비밀번호나 Face ID가 필요함 */
export type LockStatus = 'open' | 'covered' | 'locked'

interface LockState {
  status: LockStatus
  hiddenAt?: number
  setStatus: (status: LockStatus) => void
  markHidden: () => void
}

export const useLockStore = create<LockState>()((set) => ({
  // 잠금을 켜 두었으면 앱을 열 때마다 잠긴 채로 시작한다.
  status: readLockConfig() ? 'locked' : 'open',
  setStatus: (status) => set({ status }),
  markHidden: () => set({ hiddenAt: Date.now() }),
}))
