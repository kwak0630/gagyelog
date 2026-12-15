import { Outlet, ScrollRestoration, useLocation, useMatch } from 'react-router'
import { Fab } from '@/components/common/Fab'
import { TabBar } from '@/components/common/TabBar'
import { Toaster } from '@/components/common/Toaster'
import { useChallengeSync, useHasActiveChallenge } from '@/features/challenge'
import { usePwa } from '@/features/pwa'
import { useRecurringSync } from '@/features/recurring'
import { EntrySheet } from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { useUiStore } from '@/stores/uiStore'
import { useHideOnScroll } from './useHideOnScroll'
import { useMaintenance } from './useMaintenance'

export function AppLayout() {
  const openEntrySheet = useUiStore((state) => state.openEntrySheet)

  const { pathname } = useLocation()
  const ledger = useUiStore((state) => state.ledger)
  // 달력에서 고른 날이 있으면 그날 내역으로 적는다.
  const date =
    pathname === '/ledger' && ledger.view === 'calendar'
      ? ledger.date
      : undefined

  // 계좌 화면에서는 그 계좌로 적는다.
  const accountId = useMatch('/assets/:id')?.params.id

  const today = useToday()
  useRecurringSync(today)
  useMaintenance(today)
  usePwa()
  useChallengeSync(today)
  const hasChallenge = useHasActiveChallenge(today)
  const isFabHidden = useHideOnScroll()

  return (
    <>
      {/* 홈 화면 앱은 상태 표시줄이 화면 위에 겹친다. 그 밑으로 내용이 비쳐 뿌옇게 보이지 않게 바탕색으로 가린다. */}
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-bg"
      />
      {/* 아래 여백은 떠 있는 탭바와 FAB에 마지막 내용이 가리지 않을 만큼 둔다. */}
      <main className="mx-auto max-w-xl space-y-6 pt-[calc(env(safe-area-inset-top)+2rem)] pr-[calc(env(safe-area-inset-right)+1rem)] pb-[calc(env(safe-area-inset-bottom)+10rem)] pl-[calc(env(safe-area-inset-left)+1rem)]">
        <Outlet />
      </main>

      {/* 빈 곳은 아래 내용이 눌리도록 클릭을 통과시킨다. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-xl flex-col gap-3 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] *:pointer-events-auto">
        <div className="mr-1 self-end">
          <Fab
            isHidden={isFabHidden}
            label={date && `${Number(date.slice(8))}일에 내역 추가`}
            onClick={() => openEntrySheet({ type: 'new', date, accountId })}
          />
        </div>
        <TabBar hasChallenge={hasChallenge} />
      </div>

      <EntrySheet />
      <Toaster />
      <ScrollRestoration />
    </>
  )
}
