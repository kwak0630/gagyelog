import { Outlet, ScrollRestoration } from 'react-router'
import { BottomSheet } from '@/components/common/BottomSheet'
import { Fab } from '@/components/common/Fab'
import { TabBar } from '@/components/common/TabBar'
import { useUiStore } from '@/stores/uiStore'

export function AppLayout() {
  const isEntrySheetOpen = useUiStore((state) => state.isEntrySheetOpen)
  const setEntrySheetOpen = useUiStore((state) => state.setEntrySheetOpen)

  return (
    <>
      {/* 아래 여백은 떠 있는 탭바와 FAB에 마지막 내용이 가리지 않을 만큼 둔다. */}
      <main className="mx-auto max-w-xl space-y-6 pt-[calc(env(safe-area-inset-top)+0.5rem)] pr-[calc(env(safe-area-inset-right)+1rem)] pb-[calc(env(safe-area-inset-bottom)+10rem)] pl-[calc(env(safe-area-inset-left)+1rem)]">
        <Outlet />
      </main>

      {/* 빈 곳은 아래 내용이 눌리도록 클릭을 통과시킨다. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-xl flex-col gap-3 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] *:pointer-events-auto">
        <div className="mr-1 self-end">
          <Fab onClick={() => setEntrySheetOpen(true)} />
        </div>
        <TabBar />
      </div>

      <BottomSheet
        open={isEntrySheetOpen}
        onOpenChange={setEntrySheetOpen}
        title="직접 입력"
      >
        {/* 7단계에서 입력 화면으로 바꾼다. */}
        <p className="pb-4 text-ink-muted">입력 화면을 준비하고 있어요.</p>
      </BottomSheet>
      <ScrollRestoration />
    </>
  )
}
