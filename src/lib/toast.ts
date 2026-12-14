import { Toast } from '@base-ui/react/toast'

export const toastManager = Toast.createToastManager()

export function showToast(title: string) {
  toastManager.add({ title })
}

/** 5초 동안 되돌릴 수 있는 알림 */
export function showUndoToast(title: string, undo: () => Promise<void>) {
  const id = toastManager.add({
    title,
    timeout: 5000,
    actionProps: {
      children: '되돌리기',
      onClick: () => {
        toastManager.close(id)
        undo().then(
          () => showToast('되돌렸어요.'),
          () => showToast('되돌리지 못했어요.'),
        )
      },
    },
  })
}
