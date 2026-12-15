import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { canUseBiometric, registerBiometric } from '../lib/biometric'
import {
  createLockConfig,
  readLockConfig,
  verifyPin,
  writeLockConfig,
  type LockConfig,
} from '../lib/lockConfig'
import { PinEntry } from './PinEntry'

type Mode =
  | { type: 'idle' }
  /** 새 비밀번호 받기 */
  | { type: 'new' }
  | { type: 'confirm'; pin: string }
  /** 지금 비밀번호 확인 */
  | { type: 'verify'; then: 'change' | 'off' }

export function LockSettings() {
  const [config, setConfig] = useState<LockConfig | undefined>(readLockConfig)
  const [mode, setMode] = useState<Mode>({ type: 'idle' })
  const [message, setMessage] = useState('')
  const [hasBiometric, setHasBiometric] = useState(false)

  useEffect(() => {
    void canUseBiometric().then(setHasBiometric)
  }, [])

  function save(next: LockConfig | undefined) {
    writeLockConfig(next)
    setConfig(next)
  }

  async function onPin(pin: string) {
    setMessage('')
    if (mode.type === 'new') return setMode({ type: 'confirm', pin })
    if (mode.type === 'confirm') {
      if (pin !== mode.pin) {
        setMessage('처음 누른 것과 달라요. 다시 정해 주세요.')
        return setMode({ type: 'new' })
      }
      // 비밀번호만 바꿀 때는 등록해 둔 Face ID를 그대로 둔다.
      save({
        ...(await createLockConfig(pin)),
        credentialId: config?.credentialId,
      })
      return setMode({ type: 'idle' })
    }
    if (mode.type === 'verify' && config) {
      if (!(await verifyPin(config, pin)))
        return setMessage('비밀번호가 달라요.')
      if (mode.then === 'off') {
        save(undefined)
        return setMode({ type: 'idle' })
      }
      return setMode({ type: 'new' })
    }
  }

  async function toggleBiometric() {
    if (!config) return
    if (config.credentialId) return save({ ...config, credentialId: undefined })
    try {
      save({ ...config, credentialId: await registerBiometric() })
      setMessage('')
    } catch {
      setMessage('Face ID를 등록하지 못했어요. 다시 해 주세요.')
    }
  }

  if (mode.type !== 'idle') {
    const titles = {
      new: '새 비밀번호 4자리를 눌러 주세요',
      confirm: '한 번 더 눌러 주세요',
      verify: '지금 비밀번호를 눌러 주세요',
    }
    return (
      <section
        aria-label="비밀번호"
        className="space-y-4 rounded-lg bg-surface p-4 pb-6"
      >
        <PinEntry
          title={titles[mode.type]}
          message={message}
          onComplete={onPin}
        />
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            setMode({ type: 'idle' })
            setMessage('')
          }}
        >
          취소
        </Button>
      </section>
    )
  }

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-lg bg-surface p-4">
        <p className="text-label text-ink-muted">
          앱을 열 때와 5분 넘게 다른 앱에 있다 돌아올 때 잠가요. 이 기기에만
          적용되고 백업에는 들어가지 않아요. 비밀번호를 잊으면 열 수 없으니 꼭
          기억해 주세요.
        </p>
        {config ? (
          <div className="space-y-2">
            {hasBiometric && (
              <Button
                variant="secondary"
                className="w-full"
                onClick={toggleBiometric}
              >
                {config.credentialId ? 'Face ID 끄기' : 'Face ID로도 열기'}
              </Button>
            )}
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => setMode({ type: 'verify', then: 'change' })}
            >
              비밀번호 바꾸기
            </Button>
            <Button
              variant="danger"
              className="w-full"
              onClick={() => setMode({ type: 'verify', then: 'off' })}
            >
              앱 잠금 끄기
            </Button>
          </div>
        ) : (
          <Button className="w-full" onClick={() => setMode({ type: 'new' })}>
            앱 잠금 켜기
          </Button>
        )}
        <p role="status" className="text-label text-expense empty:hidden">
          {message}
        </p>
      </section>
      <p className="text-label text-ink-muted">
        {config
          ? `앱 잠금이 켜져 있어요${config.credentialId ? ' · Face ID 사용 중' : ''}.`
          : '앱 잠금이 꺼져 있어요.'}
      </p>
    </div>
  )
}
