import { useEffect } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { showToast, toastManager } from '@/lib/toast'

const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000

let isStarted = false

/** 오프라인 준비, 새 버전 알림, 저장 공간 보호. 앱을 켤 때 한 번만 시작한다. */
export function usePwa() {
  useEffect(() => {
    if (isStarted) return
    isStarted = true
    startServiceWorker()
    void requestPersistentStorage()
  }, [])
}

function startServiceWorker() {
  // 적던 내용이 사라지지 않도록 저절로 새로고침하지 않고 물어본다.
  // 지나쳐도 앱을 완전히 닫았다 열면 새 버전이 된다.
  const update = registerSW({
    onNeedRefresh: () => {
      toastManager.add({
        title: '새 버전이 있어요.',
        timeout: 15_000,
        actionProps: { children: '새로고침', onClick: () => void update() },
      })
    },
    onOfflineReady: () => showToast('이제 인터넷이 없어도 열 수 있어요.'),
    onRegisteredSW: (_url, registration) => {
      if (registration) checkUpdatesOnReturn(registration)
    },
  })
}

/** 설치한 앱은 새로 열리지 않고 이어서 켜질 때가 많아 돌아올 때 새 버전을 확인한다. */
function checkUpdatesOnReturn(registration: ServiceWorkerRegistration) {
  let checkedAt = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    if (Date.now() - checkedAt < UPDATE_CHECK_INTERVAL) return
    checkedAt = Date.now()
    // 오프라인이면 실패한다. 다음에 다시 확인한다.
    registration.update().catch(() => {})
  })
}

/** 기기 공간이 모자라도 브라우저가 장부를 지우지 않게 부탁한다. */
async function requestPersistentStorage() {
  try {
    if (await navigator.storage?.persisted?.()) return
    await navigator.storage?.persist?.()
  } catch {
    // 허락받지 못해도 그대로 쓸 수 있다.
  }
}
