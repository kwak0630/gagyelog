import { expect, it } from 'vitest'
import { listInstallments, splitInstallment } from './installment'
import { makeTransaction } from './testing'

it('원 단위로 나누고 남는 돈은 첫 회에 더한다', () => {
  expect(splitInstallment(100_000, 3)).toEqual([33_334, 33_333, 33_333])
  expect(splitInstallment(300_000, 3)).toEqual([100_000, 100_000, 100_000])
})

it('남은 할부를 회차와 남은 돈으로 보여 주고, 다 낸 것은 뺀다', () => {
  const tv = makeTransaction({
    accountId: 'card',
    date: '2026-12-12',
    amount: 300_000,
    content: 'TV',
    installment: { months: 3, interestFree: true },
  })
  const old = makeTransaction({
    accountId: 'card',
    date: '2026-09-01',
    amount: 60_000,
    installment: { months: 2, interestFree: false },
  })
  const cash = makeTransaction({
    accountId: 'card',
    date: '2026-12-13',
    amount: 5_000,
  })
  // 말일 마감: 다음 결제(1/12)는 12월 사용분
  expect(listInstallments('card', [tv, old, cash], 31, '2026-12-31')).toEqual([
    {
      transaction: tv,
      months: 3,
      billed: 1,
      remaining: 200_000,
      monthly: 100_000,
    },
  ])
})
