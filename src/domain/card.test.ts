import { expect, it } from 'vitest'
import { calculateCardDue, getCardBilling } from './card'
import { makeAccount, makeTransaction } from './testing'

it.each([
  // [마감일, 결제일, 오늘, 결제 날짜, 사용 시작, 사용 끝]
  [11, 25, '2026-12-14', '2026-12-25', '2026-11-12', '2026-12-11'],
  [11, 25, '2026-12-25', '2026-12-25', '2026-11-12', '2026-12-11'],
  [11, 25, '2026-12-26', '2027-01-25', '2026-12-12', '2027-01-11'],
  // 말일 마감, 다음 달 14일 결제
  [31, 14, '2027-03-01', '2027-03-14', '2027-02-01', '2027-02-28'],
  // 마감일과 결제일이 같으면 지난달에 마감한 기간
  [15, 15, '2026-12-14', '2026-12-15', '2026-10-16', '2026-11-15'],
])(
  '%s일 마감 %s일 결제, 오늘 %s',
  (settlementDay, paymentDay, today, paymentDate, start, end) => {
    expect(getCardBilling({ settlementDay, paymentDay }, today)).toEqual({
      paymentDate,
      usage: { start, end },
    })
  },
)

it('마감일이나 결제일을 모르면 계산하지 않는다', () => {
  expect(getCardBilling({ paymentDay: 25 }, '2026-12-14')).toBeUndefined()
})

const card = makeAccount({ id: 'card', settlementDay: 11, paymentDay: 25 })
const spend = (date: string, amount: number) =>
  makeTransaction({ accountId: 'card', date, amount })
const pay = (date: string, amount: number) =>
  makeTransaction({ kind: 'transfer', toAccountId: 'card', date, amount })

function getDue(
  transactions: ReturnType<typeof spend>[],
  today = '2026-12-14',
) {
  const billing = getCardBilling(card, today)
  if (!billing) throw new Error('결제일이 있어야 해요.')
  return calculateCardDue(card, transactions, billing, today)
}

it('마감 뒤에 쓴 돈은 빼고, 마감 뒤에 갚은 돈은 덜어낸다', () => {
  const transactions = [spend('2026-12-01', 50_000), spend('2026-12-12', 7_000)]
  expect(getDue(transactions)).toMatchObject({ amount: 50_000 })
  expect(getDue([...transactions, pay('2026-12-13', 20_000)])).toMatchObject({
    amount: 30_000,
    carriedOver: 0,
  })
  expect(getDue([...transactions, pay('2026-12-13', 60_000)])).toMatchObject({
    amount: 0,
  })
  // 아직 오지 않은 날에 적어 둔 결제는 갚은 것이 아니다
  expect(getDue([...transactions, pay('2026-12-25', 50_000)])).toMatchObject({
    amount: 50_000,
  })
})

it('지난 결제일에 못 낸 돈을 다음 결제에 더하고 따로 알린다', () => {
  expect(
    getDue([spend('2026-11-01', 10_000), spend('2026-12-01', 5_000)]),
  ).toEqual({ amount: 15_000, carriedOver: 10_000, deferred: 0 })
  expect(getDue([])).toEqual({ amount: 0, carriedOver: 0, deferred: 0 })
})

it('할부는 이번 회차만 결제 예정에 넣고 남은 회차는 미뤄 둔다', () => {
  // 말일 마감, 다음 달 12일 결제. 12/12에 30만 원 3개월 할부
  const monthEnd = makeAccount({
    id: 'card',
    settlementDay: 31,
    paymentDay: 12,
  })
  const bought = makeTransaction({
    accountId: 'card',
    date: '2026-12-12',
    amount: 300_000,
    installment: { months: 3, interestFree: true },
  })
  const lunch = makeTransaction({
    accountId: 'card',
    date: '2026-12-20',
    amount: 9_000,
  })
  const due = (today: string, transactions = [bought, lunch]) => {
    const billing = getCardBilling(monthEnd, today)
    if (!billing) throw new Error('마감일·결제일이 있어야 해요')
    return {
      paymentDate: billing.paymentDate,
      ...calculateCardDue(monthEnd, transactions, billing, today),
    }
  }
  // 1/12 결제: 첫 회 10만 + 점심 9천
  expect(due('2027-01-05')).toEqual({
    paymentDate: '2027-01-12',
    amount: 109_000,
    carriedOver: 0,
    deferred: 200_000,
  })
  // 1/12에 냈으면 2/12에는 두 번째 회차만
  const paidJan = makeTransaction({
    kind: 'transfer',
    accountId: 'bank',
    toAccountId: 'card',
    date: '2027-01-12',
    amount: 109_000,
  })
  expect(due('2027-02-01', [bought, lunch, paidJan])).toEqual({
    paymentDate: '2027-02-12',
    amount: 100_000,
    carriedOver: 0,
    deferred: 100_000,
  })
})
