/**
 * 앱 잠금 설정. 이 기기에서만 쓰는 값이라 화면 설정처럼 localStorage에 두고 백업에 넣지 않는다.
 * 데이터를 암호화하는 것이 아니라 남이 화면을 보지 못하게 가리는 잠금이다.
 */
export interface LockConfig {
  /** SHA-256(salt + 비밀번호) */
  pinHash: string
  salt: string
  /** Face ID로 만든 패스키의 id(base64url). 없으면 비밀번호만 쓴다. */
  credentialId?: string
}

export const LOCK_KEY = 'gagyelog:lock'
export const PIN_LENGTH = 4
/** 이만큼 넘게 다른 앱에 있다 돌아오면 다시 잠근다. */
export const LOCK_AFTER_MS = 5 * 60_000
/** 비밀번호를 이만큼 틀리면 잠시 기다리게 한다. */
export const MAX_ATTEMPTS = 5
export const WAIT_MS = 30_000

export function readLockConfig(): LockConfig | undefined {
  try {
    const value = JSON.parse(
      localStorage.getItem(LOCK_KEY) ?? 'null',
    ) as LockConfig | null
    return value?.pinHash && value.salt ? value : undefined
  } catch {
    return undefined
  }
}

export function writeLockConfig(config: LockConfig | undefined) {
  if (config) localStorage.setItem(LOCK_KEY, JSON.stringify(config))
  else localStorage.removeItem(LOCK_KEY)
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}${pin}`)
  return toHex(await crypto.subtle.digest('SHA-256', data))
}

export async function createLockConfig(pin: string): Promise<LockConfig> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  return { salt, pinHash: await hashPin(pin, salt) }
}

export async function verifyPin(
  config: LockConfig,
  pin: string,
): Promise<boolean> {
  return (await hashPin(pin, config.salt)) === config.pinHash
}
