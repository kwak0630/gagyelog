import { evaluateExpression } from '@/domain/calculator'
import type {
  DateString,
  Entity,
  Transaction,
  TransactionKind,
} from '@/domain/model'

/** 잔액 보정은 자산 화면에서 따로 다룬다. */
export type EntryKind = Exclude<TransactionKind, 'adjust'>

/** 입력 중인 값. 저장할 때 toTransactionInput으로 바꾼다. */
export interface EntryDraft {
  kind: EntryKind
  /** 키패드로 누른 식. 예: '12000+3500' */
  expression: string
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
}

export type TransactionInput = Omit<Transaction, keyof Entity>

export function createDraft(
  date: DateString,
  time: string,
  accountId: string,
): EntryDraft {
  return {
    kind: 'expense',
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
  }
}

export function draftFromTransaction(transaction: Transaction): EntryDraft {
  const { kind, amount, fee } = transaction
  if (kind === 'adjust') throw new Error('잔액 보정은 여기서 고칠 수 없어요.')
  return {
    kind,
    expression: String(Math.abs(amount)),
    isRefund: kind === 'expense' && amount < 0,
    date: transaction.date,
    time: transaction.time ?? '',
    content: transaction.content,
    categoryId: transaction.categoryId ?? '',
    accountId: transaction.accountId,
    toAccountId: transaction.toAccountId ?? '',
    fee: fee ? String(fee) : '',
    memo: transaction.memo,
  }
}

/** 종류를 바꾸면 그 종류에 맞지 않는 값은 비운다. */
export function changeKind(draft: EntryDraft, kind: EntryKind): EntryDraft {
  if (draft.kind === kind) return draft
  return { ...draft, kind, categoryId: '', isRefund: false }
}

/** '하나 더'로 저장한 뒤 이어서 적을 값. 날짜와 계좌는 그대로 둔다. */
export function nextDraft(draft: EntryDraft): EntryDraft {
  return {
    ...draft,
    expression: '',
    isRefund: false,
    content: '',
    categoryId: '',
    fee: '',
    memo: '',
  }
}

export type DraftResult =
  { ok: true; input: TransactionInput } | { ok: false; message: string }

const fail = (message: string): DraftResult => ({ ok: false, message })

/** @param base 수정할 때 화면에 없는 값(태그, 출처 등)을 지키기 위한 원래 거래 */
export function toTransactionInput(
  draft: EntryDraft,
  base?: TransactionInput,
): DraftResult {
  const { kind } = draft
  const isTransfer = kind === 'transfer'
  const amount = evaluateExpression(draft.expression)

  if (amount === undefined || amount === 0) return fail('금액을 입력해 주세요.')
  if (amount < 0) return fail('금액은 0보다 커야 해요.')
  if (!draft.date) return fail('날짜를 골라 주세요.')
  if (!draft.accountId) return fail('계좌를 골라 주세요.')
  if (isTransfer && !draft.toAccountId) return fail('받는 계좌를 골라 주세요.')
  if (isTransfer && draft.toAccountId === draft.accountId) {
    return fail('보내는 계좌와 받는 계좌가 같아요.')
  }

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
      amount: kind === 'expense' && draft.isRefund ? -amount : amount,
      accountId: draft.accountId,
      toAccountId: isTransfer ? draft.toAccountId : undefined,
      fee: (isTransfer && Number(draft.fee)) || undefined,
      categoryId: (!isTransfer && draft.categoryId) || undefined,
      content: draft.content.trim(),
      memo: draft.memo.trim(),
    },
  }
}
