import { Toast } from '@base-ui/react/toast'
import { toastManager } from '@/lib/toast'

/** 키보드와 입력 시트에 가리지 않도록 화면 위쪽에 띄운다. */
export function Toaster() {
  return (
    <Toast.Provider toastManager={toastManager} limit={1}>
      <Toast.Portal>
        <Toast.Viewport
          aria-label="알림"
          className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.5rem)] z-60 mx-auto flex max-w-xl flex-col px-3"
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
      swipeDirection="up"
      className="rounded-lg bg-ink text-bg shadow-fab data-ending-style:opacity-0 data-limited:hidden data-starting-style:opacity-0 motion-safe:transition-opacity"
    >
      <Toast.Content className="flex min-h-tap items-center justify-between gap-3 py-1 pr-1 pl-4">
        <Toast.Title className="text-label" />
        <Toast.Action className="min-h-tap shrink-0 rounded-md px-3 text-label font-semibold underline focus-visible:-outline-offset-3 focus-visible:outline-bg" />
      </Toast.Content>
    </Toast.Root>
  ))
}
