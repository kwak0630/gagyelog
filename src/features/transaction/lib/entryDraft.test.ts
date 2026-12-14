import { expect, it } from 'vitest'
import { makeTransaction } from '@/domain/testing'
import {
  changeKind,
  createDraft,
  draftFromTransaction,
  nextDraft,
  toTransactionInput,
  type EntryDraft,
} from './entryDraft'

const draft = (patch: Partial<EntryDraft> = {}): EntryDraft => ({
  ...createDraft('2026-12-14', '12:40', 'bank'),
  expression: '9000',
  ...patch,
})

it('식을 계산해 거래로 바꾼다', () => {
  const result = toTransactionInput(
    draft({ expression: '9000+500', content: ' 점심 ', categoryId: 'food' }),
  )
  expect(result).toMatchObject({
    ok: true,
    input: {
      kind: 'expense',
      amount: 9_500,
      content: '점심',
      categoryId: 'food',
      time: '12:40',
      source: 'manual',
    },
  })
})

it('환불은 음수 지출로 저장하고 다시 열면 그대로 보인다', () => {
  const result = toTransactionInput(draft({ isRefund: true }))
  if (!result.ok) throw new Error(result.message)
  expect(result.input.amount).toBe(-9_000)
  expect(draftFromTransaction(makeTransaction(result.input))).toMatchObject({
    expression: '9000',
    isRefund: true,
  })
})

it('이체에는 분류가, 지출에는 받는 계좌와 수수료가 남지 않는다', () => {
  const leftover = { toAccountId: 'card', fee: '500', categoryId: 'food' }
  expect(
    toTransactionInput(draft({ ...leftover, kind: 'transfer' })),
  ).toMatchObject({
    input: { toAccountId: 'card', fee: 500, categoryId: undefined },
  })
  expect(toTransactionInput(draft(leftover))).toMatchObject({
    input: { toAccountId: undefined, fee: undefined, categoryId: 'food' },
  })
})

it.each<[Partial<EntryDraft>, string]>([
  [{ expression: '' }, '금액을 입력해 주세요.'],
  [{ expression: '1000-3000' }, '금액은 0보다 커야 해요.'],
  [{ date: '' }, '날짜를 골라 주세요.'],
  [{ accountId: '' }, '계좌를 골라 주세요.'],
  [{ kind: 'transfer' }, '받는 계좌를 골라 주세요.'],
  [
    { kind: 'transfer', toAccountId: 'bank' },
    '보내는 계좌와 받는 계좌가 같아요.',
  ],
])('%o → %s', (patch, message) => {
  expect(toTransactionInput(draft(patch))).toEqual({ ok: false, message })
})

it('수정할 때 화면에 없는 값은 지킨다', () => {
  const base = makeTransaction({ tagIds: ['여행'], source: 'sms' })
  expect(toTransactionInput(draft(), base)).toMatchObject({
    input: { tagIds: ['여행'], source: 'sms', amount: 9_000 },
  })
})

it('종류를 바꾸면 분류를, 하나 더를 누르면 금액과 내용을 비운다', () => {
  const filled = draft({ categoryId: 'food', content: '점심' })
  expect(changeKind(filled, 'income').categoryId).toBe('')
  expect(nextDraft(filled)).toMatchObject({
    expression: '',
    content: '',
    date: '2026-12-14',
    accountId: 'bank',
  })
})
