import { evaluateExpression } from '@/domain/calculator'
import {
  convertToKrw,
  getMinorDigits,
  normalizeRate,
  toDecimalString,
} from '@/domain/fx'
import type {
  CurrencyCode,
  DateString,
  Entity,
  Transaction,
  TransactionKind,
  TransactionTemplate,
} from '@/domain/model'
import type { AppliedRate } from '@/features/fx'
import type { RepeatChoice } from '@/features/recurring'

/** 잔액 보정은 자산 화면에서 따로 다룬다. */
export type EntryKind = Exclude<TransactionKind, 'adjust'>

/** 입력 중인 값. 저장할 때 toTransactionInput으로 바꾼다. */
export interface EntryDraft {
  kind: EntryKind
  currency: CurrencyCode
  /** 키패드로 누른 식. 외화면 외화 금액. 예: '12000+3500' */
  expression: string
  /** 직접 고쳤거나 이미 저장된 환율. 없으면 거래일 환율을 자동으로 쓴다. */
  fixedRate?: AppliedRate
  /** 돌려받은 지출. 음수 지출로 저장한다. */
  isRefund: boolean
  date: DateString
  time: string
  content: string
  categoryId: string
  accountId: string
  toAccountId: string
  fee: string
  memo: string
  /** 띄어쓰기로 나눈 태그 이름 */
  tags: string
  repeat: RepeatChoice | 'none'
  isFavorite: boolean
  /** 카드 할부 개월. 0이면 일시불 */
  installment: number
}

/** 입력 시트에서 고르는 할부 개월 */
export const INSTALLMENT_MONTHS = [2, 3, 4, 5, 6, 10, 12, 18, 24] as const

export type TransactionInput = Omit<Transaction, keyof Entity>

export function createDraft(
  date: DateString,
  time: string,
  accountId: string,
): EntryDraft {
  return {
    kind: 'expense',
    currency: 'KRW',
    expression: '',
    isRefund: false,
    date,
    time,
    content: '',
    categoryId: '',
    accountId,
    toAccountId: '',
    fee: '',
    memo: '',
    tags: '',
    repeat: 'none',
    isFavorite: false,
    installment: 0,
  }
}

export function draftFromTemplate(
  template: TransactionTemplate,
  date: DateString,
  tagNames: readonly string[],
): EntryDraft {
  const { kind, amount, fee, fx } = template
  if (kind === 'adjust') throw new Error('잔액 보정은 여기서 고칠 수 없어요.')
  return {
    ...createDraft(date, '', template.accountId),
    kind,
    currency: fx?.currency ?? 'KRW',
    expression: fx
      ? toDecimalString(Math.abs(fx.originalAmount), fx.currency)
      : String(Math.abs(amount)),
    isRefund: kind === 'expense' && amount < 0,
    content: template.content,
    categoryId: template.categoryId ?? '',
    toAccountId: template.toAccountId ?? '',
    fee: fee ? String(fee) : '',
    memo: template.memo,
    tags: tagNames.join(' '),
  }
}

export function draftFromTransaction(
  transaction: Transaction,
  tagNames: readonly string[],
): EntryDraft {
  const { fx, date, time = '' } = transaction
  return {
    ...draftFromTemplate(transaction, date, tagNames),
    time,
    installment: transaction.installment?.months ?? 0,
    // 저장된 원화는 사용자가 바꾸기 전까지 그대로 둔다.
    fixedRate: fx && {
      rate: fx.rate,
      rateDate: fx.rateDate,
      rateSource: fx.rateSource === 'manual' ? 'manual' : 'api',
      needsCheck: fx.needsCheck,
    },
  }
}

export function changeCurrency(
  draft: EntryDraft,
  currency: CurrencyCode,
): EntryDraft {
  if (draft.currency === currency) return draft
  return {
    ...draft,
    currency,
    fixedRate: undefined,
    expression:
      getMinorDigits(currency) === 0
        ? draft.expression.replace(/\.\d*/g, '')
        : draft.expression,
  }
}

/** 종류를 바꾸면 그 종류에 맞지 않는 값은 비운다. */
export function changeKind(draft: EntryDraft, kind: EntryKind): EntryDraft {
  if (draft.kind === kind) return draft
  const next = { ...draft, kind, categoryId: '', isRefund: false }
  return kind === 'transfer' ? changeCurrency(next, 'KRW') : next
}

/** '하나 더'로 저장한 뒤 이어서 적을 값. 날짜와 계좌, 통화는 그대로 둔다. */
export function nextDraft(draft: EntryDraft): EntryDraft {
  return {
    ...draft,
    expression: '',
    fixedRate: undefined,
    isRefund: false,
    content: '',
    categoryId: '',
    fee: '',
    memo: '',
    tags: '',
    repeat: 'none',
    isFavorite: false,
    installment: 0,
  }
}

/** '#여행 회사, 여행' → ['여행', '회사'] */
export function parseTagNames(text: string): string[] {
  return [...new Set(text.split(/[\s,#]+/).filter(Boolean))]
}

export interface DraftAmount {
  /** 입력한 통화의 최소 단위 정수 */
  original?: number
  /** 원화 정수 */
  krw?: number
  rate?: AppliedRate
}

/** @param autoRate 거래일 환율. fixedRate가 있으면 쓰지 않는다. */
export function getDraftAmount(
  draft: EntryDraft,
  autoRate?: AppliedRate | null,
): DraftAmount {
  const { currency, expression } = draft
  const original = evaluateExpression(expression, getMinorDigits(currency))
  if (currency === 'KRW') return { original, krw: original }

  const rate = draft.fixedRate ?? autoRate ?? undefined
  const value = rate && normalizeRate(rate.rate)
  if (!value) return { original, rate }
  return {
    original,
    rate: { ...rate, rate: value },
    krw:
      original === undefined
        ? undefined
        : convertToKrw(original, currency, value),
  }
}

export type DraftResult =
  { ok: true; input: TransactionInput } | { ok: false; message: string }

const fail = (message: string): DraftResult => ({ ok: false, message })

interface DraftContext {
  today: DateString
  /** 카드로 쓴 외화는 청구될 때까지 예상 금액이다. */
  isCard: boolean
  autoRate?: AppliedRate | null
  /** 수정할 때 화면에 없는 값(사진, 출처 등)을 지키기 위한 원래 거래 */
  base?: TransactionInput
}

/** 태그는 이름을 id로 바꾼 뒤 저장할 때 채운다. */
export function toTransactionInput(
  draft: EntryDraft,
  { today, isCard, autoRate, base }: DraftContext,
): DraftResult {
  const { kind, currency } = draft
  const isTransfer = kind === 'transfer'
  const { original, krw, rate } = getDraftAmount(draft, autoRate)

  if (!original) return fail('금액을 입력해 주세요.')
  if (original < 0) return fail('금액은 0보다 커야 해요.')
  if (krw === undefined) {
    return fail('환율이 없어요. 환율이나 원화 금액을 직접 입력해 주세요.')
  }
  if (krw === 0) return fail('원화로 1원보다 적어요. 금액을 확인해 주세요.')
  if (!draft.date) return fail('날짜를 골라 주세요.')
  if (!draft.accountId) return fail('계좌를 골라 주세요.')
  if (isTransfer && !draft.toAccountId) return fail('받는 계좌를 골라 주세요.')
  if (isTransfer && draft.toAccountId === draft.accountId) {
    return fail('보내는 계좌와 받는 계좌가 같아요.')
  }

  const sign = kind === 'expense' && draft.isRefund ? -1 : 1
  // 할부는 카드로 쓴 지출만. 환불·반복 거래에는 붙이지 않는다.
  const months =
    isCard && kind === 'expense' && sign > 0 && draft.repeat === 'none'
      ? draft.installment
      : 0
  const isFuture = draft.date > today
  return {
    ok: true,
    input: {
      tagIds: [],
      photoIds: [],
      source: 'manual',
      ...base,
      kind,
      date: draft.date,
      time: draft.time || undefined,
      amount: sign * krw,
      fx: rate && {
        currency,
        originalAmount: sign * original,
        ...rate,
        // 아직 오지 않은 날이면 오늘 환율로 어림한 금액이다.
        needsCheck:
          rate.needsCheck || (isFuture && rate.rateSource === 'api')
            ? true
            : undefined,
        status: isCard || isFuture ? 'estimated' : 'confirmed',
      },
      accountId: draft.accountId,
      toAccountId: isTransfer ? draft.toAccountId : undefined,
      fee: (isTransfer && Number(draft.fee)) || undefined,
      categoryId: (!isTransfer && draft.categoryId) || undefined,
      installment:
        months >= 2
          ? {
              months,
              interestFree: base?.installment?.interestFree ?? false,
            }
          : undefined,
      content: draft.content.trim(),
      memo: draft.memo.trim(),
    },
  }
}

export function toTemplate(input: TransactionInput): TransactionTemplate {
  return {
    kind: input.kind,
    amount: input.amount,
    accountId: input.accountId,
    toAccountId: input.toAccountId,
    fee: input.fee,
    fx: input.fx,
    categoryId: input.categoryId,
    merchantId: input.merchantId,
    content: input.content,
    memo: input.memo,
    tagIds: input.tagIds,
    photoIds: [],
  }
}
