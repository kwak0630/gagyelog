import type { CurrencyCode } from './model'

const DERIVED_RATE_DIGITS = 6

/** 통화의 소수 자릿수. USD 2, JPY 0 */
export function getMinorDigits(currency: CurrencyCode): number {
  return (
    new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2
  )
}

/** 0.5는 0에서 먼 쪽으로 반올림한다. 분모는 양수여야 한다. */
function divideRounded(numerator: bigint, denominator: bigint): bigint {
  const abs = numerator < 0n ? -numerator : numerator
  const rounded = (abs * 2n + denominator) / (denominator * 2n)
  return numerator < 0n ? -rounded : rounded
}

/** '1392.05' → { value: 139205n, digits: 2 } */
function parseRate(rate: string) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(rate)
  const value = match ? BigInt(match[1] + (match[2] ?? '')) : 0n
  if (!match || value === 0n) {
    throw new Error(`환율은 0보다 큰 숫자여야 해요: ${rate}`)
  }
  return { value, digits: match[2]?.length ?? 0 }
}

/** 입력 중인 환율을 계산할 수 있는 모양으로 다듬는다. '1,392.' → '1392' */
export function normalizeRate(text: string): string | undefined {
  const rate = text.replaceAll(',', '').replace(/\.$/, '')
  return /^\d+(\.\d+)?$/.test(rate) && /[1-9]/.test(rate) ? rate : undefined
}

/** 최소 단위 정수를 십진 문자열로. (1349, 'USD') → '13.49' */
export function toDecimalString(
  minorAmount: number,
  currency: CurrencyCode,
): string {
  const digits = getMinorDigits(currency)
  const text = Math.abs(minorAmount)
    .toString()
    .padStart(digits + 1, '0')
  const sign = minorAmount < 0 ? '-' : ''
  if (digits === 0) return sign + text
  return `${sign}${text.slice(0, -digits)}.${text.slice(-digits)}`
}

/**
 * 외화를 원화로 바꾼다. 부동소수 오차가 없도록 정수로 곱하고 반올림은 마지막에 한 번만 한다.
 * @param originalAmount 통화별 최소 단위 정수
 */
export function convertToKrw(
  originalAmount: number,
  currency: CurrencyCode,
  rate: string,
): number {
  const { value, digits } = parseRate(rate)
  const scale = 10n ** BigInt(digits + getMinorDigits(currency))
  return Number(divideRounded(BigInt(originalAmount) * value, scale))
}

/** 원화를 직접 고쳤을 때 환율을 역산한다. */
export function deriveRate(
  krw: number,
  originalAmount: number,
  currency: CurrencyCode,
): string {
  if (originalAmount <= 0 || krw <= 0) {
    throw new Error('환율을 역산하려면 두 금액이 모두 0보다 커야 해요.')
  }
  const scaled = divideRounded(
    BigInt(krw) * 10n ** BigInt(getMinorDigits(currency) + DERIVED_RATE_DIGITS),
    BigInt(originalAmount),
  )
  const text = scaled.toString().padStart(DERIVED_RATE_DIGITS + 1, '0')
  const integer = text.slice(0, -DERIVED_RATE_DIGITS)
  const fraction = text.slice(-DERIVED_RATE_DIGITS).replace(/0+$/, '')
  return fraction ? `${integer}.${fraction}` : integer
}
