import { Drawer } from '@base-ui/react/drawer'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

interface BottomSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
}

/** 포커스 트랩, ESC·바깥 탭·아래로 밀어 닫기는 Base UI Drawer가 맡는다. */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
}: BottomSheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-black/40 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-300" />
        {/* 위쪽에 알림이 뜰 자리를 남겨 닫기 버튼을 가리지 않게 한다. */}
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          {/* data-sheet: 시트가 열려 있으면 토스트를 위로 옮기는 데 쓴다(Toaster). */}
          <Drawer.Popup
            data-sheet
            className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-4.5rem)] w-full max-w-xl translate-y-(--drawer-swipe-movement-y) flex-col rounded-t-xl bg-surface pb-[env(safe-area-inset-bottom)] text-ink shadow-sheet outline-none data-ending-style:translate-y-full data-starting-style:translate-y-full data-swiping:duration-0 motion-safe:transition-transform motion-safe:duration-300"
          >
            <div
              aria-hidden
              className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line"
            />
            <header className="flex shrink-0 items-center justify-between pr-2 pl-4">
              <Drawer.Title className="text-title">{title}</Drawer.Title>
              <Drawer.Close
                aria-label="닫기"
                className="grid size-tap place-items-center rounded-md text-ink-muted"
              >
                <X aria-hidden className="size-5" />
              </Drawer.Close>
            </header>
            {/* scroll-pb: 포커스한 요소가 아래에 고정된 버튼 밑에 숨지 않게 한다. */}
            <Drawer.Content className="min-h-0 scroll-pb-28 overflow-y-auto overscroll-contain p-4 pt-2">
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
