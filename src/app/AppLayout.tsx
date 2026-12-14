import { Outlet, ScrollRestoration } from 'react-router'
import { Fab } from '@/components/common/Fab'
import { TabBar } from '@/components/common/TabBar'
import { Toaster } from '@/components/common/Toaster'
import { useRecurringSync } from '@/features/recurring'
import { EntrySheet } from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { useUiStore } from '@/stores/uiStore'

export function AppLayout() {
  const openEntrySheet = useUiStore((state) => state.openEntrySheet)

  useRecurringSync(useToday())

  return (
    <>
      {/* 아래 여백은 떠 있는 탭바와 FAB에 마지막 내용이 가리지 않을 만큼 둔다. */}
      <main className="mx-auto max-w-xl space-y-6 pt-[calc(env(safe-area-inset-top)+0.5rem)] pr-[calc(env(safe-area-inset-right)+1rem)] pb-[calc(env(safe-area-inset-bottom)+10rem)] pl-[calc(env(safe-area-inset-left)+1rem)]">
        <Outlet />
      </main>

      {/* 빈 곳은 아래 내용이 눌리도록 클릭을 통과시킨다. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-xl flex-col gap-3 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] *:pointer-events-auto">
        <div className="mr-1 self-end">
          <Fab onClick={() => openEntrySheet()} />
        </div>
        <TabBar />
      </div>

      <EntrySheet />
      <Toaster />
      <ScrollRestoration />
    </>
  )
}
