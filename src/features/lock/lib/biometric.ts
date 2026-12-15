/**
 * Face ID·지문은 웹에서는 패스키(WebAuthn)로 쓴다. 서버가 없으니 서명을 검증하지 않고
 * "이 기기 주인이 Face ID를 통과했다"는 것만 확인한다. 화면 잠금 용도로는 충분하다.
 */

function toBase64url(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function fromBase64url(text: string): Uint8Array<ArrayBuffer> {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}

const randomBytes = () => crypto.getRandomValues(new Uint8Array(32))

export async function canUseBiometric(): Promise<boolean> {
  try {
    return (
      typeof PublicKeyCredential !== 'undefined' &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    )
  } catch {
    return false
  }
}

/** 이 기기에 패스키를 만들고 id를 돌려준다. 취소하면 예외. */
export async function registerBiometric(): Promise<string> {
  const credential = (await navigator.credentials.create({
    publicKey: {
      rp: { name: '가계log' },
      user: {
        id: randomBytes(),
        name: '가계log 잠금',
        displayName: '가계log 잠금',
      },
      challenge: randomBytes(),
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'discouraged',
      },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null
  if (!credential) throw new Error('Face ID를 등록하지 못했어요.')
  return toBase64url(credential.rawId)
}

/** Face ID를 통과하면 true. 취소·실패면 false. */
export async function verifyBiometric(credentialId: string): Promise<boolean> {
  try {
    const credential = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(),
        allowCredentials: [
          { type: 'public-key', id: fromBase64url(credentialId) },
        ],
        userVerification: 'required',
        timeout: 60_000,
      },
    })
    return credential !== null
  } catch {
    return false
  }
}
