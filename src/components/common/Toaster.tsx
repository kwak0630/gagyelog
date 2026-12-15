import { Toast } from '@base-ui/react/toast'
import { toastManager } from '@/lib/toast'

/**
 * 하단 탭바 바로 위에 띄운다. 시트가 열려 있으면 키패드·저장 버튼을 가리지 않게
 * 시트가 비워 둔 화면 위쪽으로 옮긴다. 토스트도 role=dialog라 시트는 data-sheet로 알아본다.
 */
export function Toaster() {
  return (
    <Toast.Provider toastManager={toastManager} limit={1}>
      <Toast.Portal>
        <Toast.Viewport
          aria-label="알림"
          className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+var(--tap)+2.75rem)] z-60 mx-auto flex max-w-xl flex-col px-3 [body:has([data-sheet])_&]:top-[calc(env(safe-area-inset-top)+0.5rem)] [body:has([data-sheet])_&]:bottom-auto"
        >
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}

function ToastList() {
  const { toasts } = Toast.useToastManager()
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      swipeDirection={['down', 'up']}
      className="rounded-button bg-toast text-toast-ink shadow-fab data-ending-style:opacity-0 data-limited:hidden data-starting-style:opacity-0 motion-safe:transition-opacity"
    >
      {/* 높이는 2.5rem으로 얇게. 되돌리기 버튼은 -my-1로 터치 영역 44px을 지키면서 높이를 늘리지 않는다. */}
      <Toast.Content className="flex min-h-10 items-center justify-between gap-3 py-0 pr-1 pl-4">
        <Toast.Title className="text-label" />
        <Toast.Action className="-my-1 min-h-tap shrink-0 rounded-button-inner px-3 text-label font-semibold underline focus-visible:-outline-offset-3 focus-visible:outline-toast-ink" />
      </Toast.Content>
    </Toast.Root>
  ))
}
