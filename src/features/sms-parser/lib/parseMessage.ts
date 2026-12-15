import { addYears, format, isAfter, parse } from 'date-fns'
import type { DateString } from '@/domain/model'
import templates from '../templates.json'

export interface Issuer {
  name: string
  keywords: string[]
  accountHints: string[]
}

export const ISSUERS: readonly Issuer[] = templates.issuers

/** 결제(승인)·취소 문자에서 읽어 낸 값 */
export interface ParsedPayment {
  /** 같은 문자를 두 번 넣지 않게 하는 열쇠(sourceRefId) */
  key: string
  issuer: Issuer
  isCancel: boolean
  /** 원화 정수 */
  amount: number
  date: DateString
  /** 'HH:mm' */
  time: string
  merchant: string
  cardTail?: string
  /** 할부 개월 수. 일시불이면 없음 */
  installmentMonths?: number
  text: string
}

export type ParseResult =
  | { ok: true; payment: ParsedPayment }
  | { ok: false; text: string; reason: string }

/**
 * 단축어가 쌓아 둔 글에서 문자를 하나씩 나눈다.
 * 단축어는 문자 사이에 빈 줄을 넣고, 붙어 있어도 [Web발신]마다 새 문자다.
 */
export function splitMessages(text: string): string[] {
  const parts = text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n|(?=\[Web발신\])/)
    .map((part) => part.trim())
    .filter(Boolean)
  // [Web발신] 바로 뒤에 빈 줄이 오는 문자는 다음 조각과 붙인다.
  return parts.reduce<string[]>((messages, part) => {
    const last = messages.at(-1)
    if (last === '[Web발신]') messages[messages.length - 1] = `${last}\n${part}`
    else messages.push(part)
    return messages
  }, [])
}

/** 문자 내용이 같으면 같은 열쇠. 띄어쓰기 차이는 무시한다(FNV-1a 32비트). */
export function messageKey(text: string): string {
  const normalized = text.replace(/\[Web발신\]/g, '').replace(/\s+/g, '')
  let hash = 0x811c9dc5
  for (const char of normalized) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `sms:${hash.toString(16).padStart(8, '0')}`
}

const DATE_TIME = /(\d{1,2})\/(\d{1,2})\s*(\d{1,2}):(\d{2})/
/** 누적·잔액 같은 합계 금액은 결제 금액이 아니다. */
const AMOUNT = /(누적|잔액|한도)?\s*:?\s*(\d{1,3}(?:,\d{3})+|\d+)\s*원/g
const FOREIGN = /\b(USD|JPY|EUR|GBP|CNY)\b/
const MASKED_NAME = /[가-힣A-Za-z]{1,2}\*[가-힣A-Za-z]{0,2}(님)?/g

/** 월/일만 오는 문자의 해를 정한다. 오늘보다 뒤면 작년 문자다. */
function toDate(month: number, day: number, today: DateString): DateString {
  const base = parse(today, 'yyyy-MM-dd', new Date())
  let date = new Date(base.getFullYear(), month - 1, day)
  if (isAfter(date, base)) date = addYears(date, -1)
  return format(date, 'yyyy-MM-dd')
}

export function parseMessage(text: string, today: DateString): ParseResult {
  const body = text.replace(/\[Web발신\]/g, '').trim()
  const fail = (reason: string): ParseResult => ({ ok: false, text, reason })

  const issuer = ISSUERS.find(({ keywords }) =>
    keywords.some((keyword) => body.includes(keyword)),
  )
  if (!issuer) return fail('어느 카드사 문자인지 모르겠어요.')

  const isCancel = body.includes('취소')
  if (!isCancel && !body.includes('승인')) {
    return fail('결제 승인이나 취소 문자가 아니에요.')
  }
  if (FOREIGN.test(body)) return fail('해외 결제는 아직 직접 적어 주세요.')

  const amountMatch = [...body.matchAll(AMOUNT)].find((match) => !match[1])
  if (!amountMatch) return fail('금액을 찾지 못했어요.')
  const amount = Number(amountMatch[2].replace(/,/g, ''))

  const dateMatch = body.match(DATE_TIME)
  if (!dateMatch) return fail('날짜와 시각을 찾지 못했어요.')
  const [, month, day, hour, minute] = dateMatch.map(Number)

  const tail = body.match(/\((\d{4})\)/)?.[1]
  const months = body.match(/(\d{1,2})\s*개월/)?.[1]

  // 알아본 조각을 모두 지우고 남은 첫 덩어리를 가게 이름으로 본다.
  const merchant = body
    .replace(/^[^\n]*?(승인|취소)(\s*취소)?/, '')
    .replace(/(누적|잔액|한도)[^\n]*/g, '')
    .replace(MASKED_NAME, '')
    .replace(AMOUNT, '')
    .replace(DATE_TIME, '')
    .replace(/\(?\s*(일시불|\d{1,2}\s*개월(\s*할부)?)\s*\)?/g, '')
    .split('\n')
    .map((line) => line.replace(/^[\s()·|/-]+|[\s()·|/-]+$/g, ''))
    .find(Boolean)
  if (!merchant) return fail('어디서 결제했는지 찾지 못했어요.')

  return {
    ok: true,
    payment: {
      key: messageKey(text),
      issuer,
      isCancel,
      amount,
      date: toDate(month, day, today),
      time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      merchant,
      cardTail: tail,
      installmentMonths: months ? Number(months) : undefined,
      text,
    },
  }
}
