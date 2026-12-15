import { ScanFace } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import { PinEntry } from './PinEntry'
import { verifyBiometric } from '../lib/biometric'
import {
  LOCK_AFTER_MS,
  MAX_ATTEMPTS,
  readLockConfig,
  verifyPin,
  WAIT_MS,
} from '../lib/lockConfig'
import { useLockStore } from '../lib/lockStore'

/**
 * 잠금을 켜 두면 앱을 열 때와 5분 넘게 다른 앱에 있다 돌아올 때 잠근다.
 * 다른 앱으로 가는 순간에는 앱 전환 화면에 장부가 보이지 않게 바로 가린다.
 */
export function LockGate() {
  const status = useLockStore((state) => state.status)

  useEffect(() => {
    function onVisibilityChange() {
      const { status, hiddenAt, setStatus, markHidden } =
        useLockStore.getState()
      if (!readLockConfig()) return
      if (document.visibilityState === 'hidden') {
        markHidden()
        if (status === 'open') setStatus('covered')
        return
      }
      if (status !== 'covered') return
      const isLong = Date.now() - (hiddenAt ?? 0) > LOCK_AFTER_MS
      setStatus(isLong ? 'locked' : 'open')
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  // 잠긴 동안 뒤의 화면(시트·알림 포함)은 누르거나 읽을 수 없게 한다.
  useEffect(() => {
    if (status === 'open') return
    const others = [...document.body.children].filter(
      (element) => !element.hasAttribute('data-lock'),
    )
    others.forEach((element) => element.setAttribute('inert', ''))
    return () => others.forEach((element) => element.removeAttribute('inert'))
  }, [status])

  if (status === 'open') return null
  return createPortal(
    <div
      data-lock
      role="dialog"
      aria-modal
      aria-label="앱 잠금"
      className="fixed inset-0 z-100 flex flex-col items-center justify-center bg-surface px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      {status === 'locked' ? (
        <LockScreen />
      ) : (
        <p className="text-title-lg text-ink-muted">가계log</p>
      )}
    </div>,
    document.body,
  )
}

function LockScreen() {
  const setStatus = useLockStore((state) => state.setStatus)
  const [config] = useState(readLockConfig)
  const [attempts, setAttempts] = useState(0)
  const [message, setMessage] = useState('')
  const [isWaiting, setWaiting] = useState(false)

  // 잠금을 끈 채로 잠겨 있으면(다른 탭에서 끔 등) 바로 연다.
  useEffect(() => {
    if (!config) setStatus('open')
  }, [config, setStatus])
  if (!config) return null

  async function tryPin(pin: string) {
    if (!config) return
    if (await verifyPin(config, pin)) return setStatus('open')
    const next = attempts + 1
    setAttempts(next)
    if (next < MAX_ATTEMPTS) {
      setMessage(`비밀번호가 달라요. (${next}/${MAX_ATTEMPTS})`)
      return
    }
    setWaiting(true)
    setMessage('여러 번 틀려서 30초 뒤에 다시 할 수 있어요.')
    setTimeout(() => {
      setWaiting(false)
      setAttempts(0)
      setMessage('')
    }, WAIT_MS)
  }

  async function tryBiometric() {
    if (!config?.credentialId) return
    if (await verifyBiometric(config.credentialId)) setStatus('open')
    else setMessage('Face ID로 열지 못했어요. 비밀번호를 눌러 주세요.')
  }

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <PinEntry
        title="비밀번호를 눌러 주세요"
        message={message}
        disabled={isWaiting}
        onComplete={tryPin}
      />
      {config.credentialId && (
        <Button variant="ghost" onClick={tryBiometric}>
          <ScanFace aria-hidden />
          Face ID로 열기
        </Button>
      )}
    </div>
  )
}
