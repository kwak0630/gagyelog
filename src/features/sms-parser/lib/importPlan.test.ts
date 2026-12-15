import { describe, expect, it } from 'vitest'
import type { Account, Transaction } from '@/domain/model'
import { buildPlan, findAccount } from './importPlan'
import { parseMessage, type ParsedPayment } from './parseMessage'

const TODAY = '2026-12-15'
function payment(text: string): ParsedPayment {
  const result = parseMessage(text, TODAY)
  if (!result.ok) throw new Error(result.reason)
  return result.payment
}
const approval = payment(
  '신한카드(1234)승인 곽*형 12,800원(일시불)12/14 13:20 스타벅스',
)
const cancel = payment(
  '신한카드(1234)승인취소 곽*형 12,800원(일시불)12/14 15:00 스타벅스',
)

const account = (id: string, name: string, cardNumberTail?: string) =>
  ({ id, name, cardNumberTail }) as Account
const tx = (patch: Partial<Transaction>) =>
  ({
    id: 't',
    kind: 'expense',
    amount: 0,
    content: '',
    accountId: 'a',
    ...patch,
  }) as Transaction

describe('findAccount', () => {
  it('끝 네 자리, 없으면 하나뿐인 같은 카드사 이름으로 찾는다', () => {
    expect(
      findAccount(approval, [
        account('a', '현대카드'),
        account('b', '내 카드', '1234'),
      ])?.id,
    ).toBe('b')
    expect(findAccount(approval, [account('a', '신한 딥드림')])?.id).toBe('a')
    expect(
      findAccount(approval, [
        account('a', '신한 체크'),
        account('b', '신한 신용'),
      ]),
    ).toBeUndefined()
  })
})

describe('buildPlan', () => {
  const accounts = [account('shinhan', '신한카드')]

  it('같은 가게를 전에 적은 분류를 쓰고, 이미 넣은 문자는 건너뛴다', () => {
    const plan = buildPlan([approval, approval], accounts, [
      tx({ content: '스타벅스', categoryId: 'cafe' }),
    ])
    expect(plan[0]).toMatchObject({
      status: 'new',
      accountId: 'shinhan',
      categoryId: 'cafe',
    })
    expect(plan[1].status).toBe('duplicate')
    expect(
      buildPlan([approval], accounts, [tx({ sourceRefId: approval.key })])[0]
        .status,
    ).toBe('duplicate')
  })

  it('취소는 원래 결제를 찾아 환불로, 없으면 따로 알린다', () => {
    const original = tx({
      id: 'o',
      amount: 12800,
      content: '스타벅스',
      accountId: 'shinhan',
    })
    expect(buildPlan([cancel], accounts, [original])[0]).toMatchObject({
      status: 'new',
      refundOf: 'o',
    })
    expect(buildPlan([cancel], accounts, [])[0].status).toBe('missingOriginal')
  })
})
