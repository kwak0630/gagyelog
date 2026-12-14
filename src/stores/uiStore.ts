import { create } from 'zustand'
import type { DateString, MonthString } from '@/domain/model'
import type { StatsUnit } from '@/domain/stats'

/** 무엇을 적거나 고칠지 */
export type EntrySheetTarget =
  /** date를 생략하면 오늘 */
  | {
      type: 'new'
      date?: DateString
      /** 생략하면 최근에 쓴 계좌 */
      accountId?: string
      /** 카드 대금처럼 값을 채워 여는 이체 */
      transfer?: { accountId?: string; toAccountId: string; amount: number }
    }
  | { type: 'transaction'; id: string }
  | { type: 'rule'; id: string }

interface EntrySheetState {
  isOpen: boolean
  target: EntrySheetTarget
  /** 열 때마다 바뀌어 입력값을 새로 시작하게 한다. */
  session: number
}

export type LedgerView = 'list' | 'calendar'

/** 가계부 탭에서 보던 자리. 다른 탭에 다녀와도 이어서 본다. */
interface LedgerState {
  view: LedgerView
  /** 생략하면 이번 달 */
  month?: MonthString
  /** 달력에서 고른 날 */
  date?: DateString
}

interface StatsState {
  unit: StatsUnit
  /** 고른 기간의 시작일. 생략하면 지금 기간 */
  start?: DateString
}

interface UiState {
  stats: StatsState
  setStats: (stats: StatsState) => void
  ledger: LedgerState
  updateLedger: (patch: Partial<LedgerState>) => void
  entrySheet: EntrySheetState
  openEntrySheet: (target?: EntrySheetTarget) => void
  closeEntrySheet: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  stats: { unit: 'month' },
  setStats: (stats) => set({ stats }),
  ledger: { view: 'calendar' },
  updateLedger: (patch) =>
    set(({ ledger }) => ({ ledger: { ...ledger, ...patch } })),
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
