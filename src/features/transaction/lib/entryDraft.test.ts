import { describe, expect, it } from 'vitest'
import { makeTransaction } from '@/domain/testing'
import {
  changeCurrency,
  changeKind,
  createDraft,
  draftFromTransaction,
  nextDraft,
  parseTagNames,
  toTransactionInput as toInput,
  type EntryDraft,
} from './entryDraft'

type Context = Parameters<typeof toInput>[1]
const toTransactionInput = (draft: EntryDraft, context?: Partial<Context>) =>
  toInput(draft, { today: '2026-12-14', isCard: false, ...context })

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
  expect(draftFromTransaction(makeTransaction(result.input), [])).toMatchObject(
    {
      expression: '9000',
      isRefund: true,
    },
  )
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
  const base = makeTransaction({ photoIds: ['영수증'], source: 'sms' })
  expect(toTransactionInput(draft(), { base })).toMatchObject({
    input: { photoIds: ['영수증'], source: 'sms', amount: 9_000 },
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

describe('외화', () => {
  const autoRate = {
    rate: '1392',
    rateDate: '2026-12-11',
    rateSource: 'api',
  } as const
  const usd = draft({ currency: 'USD', expression: '13.49' })

  it('거래일 환율로 원화를 확정하고, 카드면 예상으로 둔다', () => {
    expect(toTransactionInput(usd, { autoRate })).toMatchObject({
      input: {
        amount: 18_778,
        fx: {
          currency: 'USD',
          originalAmount: 1349,
          ...autoRate,
          status: 'confirmed',
        },
      },
    })
    expect(toTransactionInput(usd, { autoRate, isCard: true })).toMatchObject({
      input: { fx: { status: 'estimated' } },
    })
  })

  it('다시 열어 저장해도 환율이 바뀌었다고 원화가 바뀌지 않는다', () => {
    const saved = toTransactionInput(usd, { autoRate })
    if (!saved.ok) throw new Error(saved.message)
    const reopened = draftFromTransaction(makeTransaction(saved.input), [])
    expect(reopened.expression).toBe('13.49')
    expect(
      toTransactionInput(reopened, { autoRate: { ...autoRate, rate: '1500' } }),
    ).toMatchObject({ input: { amount: 18_778 } })
  })

  it('환율이 없으면 저장하지 않는다', () => {
    expect(toTransactionInput(usd, { autoRate: null }).ok).toBe(false)
    const fixedRate = { ...autoRate, rate: '' }
    expect(toTransactionInput({ ...usd, fixedRate }, { autoRate }).ok).toBe(
      false,
    )
  })

  it('아직 오지 않은 날은 확인이 필요한 예상 금액이다', () => {
    expect(
      toTransactionInput({ ...usd, date: '2026-12-20' }, { autoRate }),
    ).toMatchObject({
      input: { fx: { status: 'estimated', needsCheck: true } },
    })
  })

  it('통화를 바꾸면 환율을 다시 받고, 원화나 이체로 바꾸면 소수를 버린다', () => {
    const fixed = { ...usd, fixedRate: autoRate }
    expect(changeCurrency(fixed, 'EUR')).toMatchObject({
      expression: '13.49',
      fixedRate: undefined,
    })
    expect(changeKind(fixed, 'transfer')).toMatchObject({
      currency: 'KRW',
      expression: '13',
    })
  })
})

it('태그는 띄어쓰기, 쉼표, #으로 나누고 겹치면 하나만 남긴다', () => {
  expect(parseTagNames(' #여행 회사,여행 #회식')).toEqual([
    '여행',
    '회사',
    '회식',
  ])
})
