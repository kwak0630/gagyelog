import { describe, expect, it } from 'vitest'
import {
  calculateSharedProgress,
  countRemainingDays,
  getChallengeDailyAllowance,
  getChallengeStatus,
} from './challenge'
import type { Category, Transaction } from './model'

const tx = (patch: Partial<Transaction>) =>
  ({ kind: 'expense', date: '2026-12-16', amount: 0, ...patch }) as Transaction
const food = {
  id: 'food',
  name: '식비',
  icon: 'utensils',
  color: 'cat-1',
} as Category
const cafe = {
  id: 'cafe',
  name: '카페',
  icon: 'coffee',
  color: 'cat-2',
  parentId: 'food',
} as Category
const ride = {
  id: 'ride',
  name: '교통',
  icon: 'bus',
  color: 'cat-3',
} as Category
const period = { startDate: '2026-12-15', endDate: '2026-12-21', goal: 30000 }

describe('calculateSharedProgress', () => {
  it('기간 안 지출만 목표 대비 비율로, 분류는 상위 분류로 묶어 비율만 낸다', () => {
    const result = calculateSharedProgress(
      [
        tx({ amount: 9000, categoryId: 'food' }),
        tx({ amount: 3000, categoryId: 'cafe' }),
        tx({ amount: 6000, categoryId: 'ride' }),
        tx({ amount: 50000, date: '2026-12-14', categoryId: 'food' }),
        tx({ amount: 1000, categoryId: 'food', deletedAt: 1 }),
        tx({ kind: 'transfer', amount: 100000 }),
      ],
      [food, cafe, ride],
      period,
    )
    expect(result.spent).toBe(18000)
    expect(result.progress).toBe(600)
    expect(result.categories).toEqual([
      { name: '식비', icon: 'utensils', color: 'cat-1', share: 667 },
      { name: '교통', icon: 'bus', color: 'cat-3', share: 333 },
    ])
    // 올리는 값에는 금액이 없다.
    expect(JSON.stringify(result.categories)).not.toMatch(/9000|18000/)
  })

  it('분류 없는 지출과 환불을 다룬다', () => {
    const result = calculateSharedProgress(
      [
        tx({ amount: 1000 }),
        tx({ amount: 2000, categoryId: 'ride' }),
        tx({ amount: -2000, categoryId: 'ride' }),
      ],
      [ride],
      period,
    )
    expect(result.categories).toEqual([
      { name: '분류 없음', icon: 'circle-dashed', color: 'cat-8', share: 1000 },
    ])
  })

  it('비율의 합은 정확히 1000이다', () => {
    const result = calculateSharedProgress(
      [
        tx({ amount: 1, categoryId: 'food' }),
        tx({ amount: 1, categoryId: 'ride' }),
        tx({ amount: 1 }),
      ],
      [food, ride],
      period,
    )
    expect(result.categories.reduce((sum, { share }) => sum + share, 0)).toBe(
      1000,
    )
  })
})

describe('상태와 남은 날', () => {
  it('80%부터 거의, 100% 넘으면 넘음', () => {
    expect([0, 799, 800, 1000, 1001].map(getChallengeStatus)).toEqual([
      'ok',
      'ok',
      'near',
      'near',
      'over',
    ])
  })

  it('남은 날은 오늘 포함, 하루 권장은 남은 돈 ÷ 남은 날', () => {
    expect(countRemainingDays('2026-12-21', '2026-12-19')).toBe(3)
    expect(countRemainingDays('2026-12-21', '2026-12-22')).toBe(0)
    expect(
      getChallengeDailyAllowance(30000, 18000, '2026-12-21', '2026-12-19'),
    ).toBe(4000)
    expect(
      getChallengeDailyAllowance(30000, 40000, '2026-12-21', '2026-12-19'),
    ).toBe(0)
  })
})
