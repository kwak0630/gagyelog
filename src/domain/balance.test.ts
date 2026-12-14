import { expect, it } from 'vitest'
import { calculateBalances, summarizeAssets } from './balance'
import { makeAccount, makeTransaction } from './testing'

it('초기 잔액에 거래를 종류별로 더하고 뺀다', () => {
  const balances = calculateBalances(
    [
      makeAccount({ id: 'bank', initialBalance: 100_000 }),
      makeAccount({ id: 'card' }),
    ],
    [
      makeTransaction({ kind: 'income', amount: 50_000 }),
      makeTransaction({ accountId: 'card', amount: 30_000 }),
      // 카드 대금 납부는 이체
      makeTransaction({
        kind: 'transfer',
        amount: 20_000,
        fee: 500,
        toAccountId: 'card',
      }),
      makeTransaction({ kind: 'adjust', amount: -1_500 }),
    ],
    '2026-12-14',
  )
  expect(Object.fromEntries(balances)).toEqual({ bank: 128_000, card: -10_000 })
})

it('초기 날짜 전, 기준일 뒤, 휴지통 거래는 빼고 센다', () => {
  const balances = calculateBalances(
    [makeAccount({ initialBalance: 10_000, initialDate: '2026-12-10' })],
    [
      makeTransaction({ date: '2026-12-09', amount: 1 }),
      makeTransaction({ date: '2026-12-10', amount: 20 }),
      makeTransaction({ date: '2026-12-14', amount: 300 }),
      makeTransaction({ date: '2026-12-15', amount: 4_000 }),
      makeTransaction({ amount: 5_000, deletedAt: 1 }),
      makeTransaction({ accountId: '지운 계좌', amount: 6_000 }),
    ],
    '2026-12-14',
  )
  expect(balances.get('bank')).toBe(9_680)
})

it('순자산은 합계 포함 계좌만, 숨김과 관계없이 더한다', () => {
  const accounts = [
    makeAccount({ id: 'bank', isHidden: true }),
    makeAccount({ id: 'loan' }),
    makeAccount({ id: 'excluded', includeInTotal: false }),
  ]
  const balances = new Map([
    ['bank', 500_000],
    ['loan', -200_000],
    ['excluded', 999],
  ])
  expect(summarizeAssets(accounts, balances)).toEqual({
    assets: 500_000,
    liabilities: 200_000,
    netWorth: 300_000,
  })
})
