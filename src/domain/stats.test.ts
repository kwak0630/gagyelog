import { expect, it } from 'vitest'
import { average, getRecentRanges, isCovered, projectExpense } from './stats'

const today = '2026-12-14'
const rule = { monthStartDay: 1, weekStart: 0 } as const

it('오늘이 든 기간까지 거슬러 올라간다', () => {
  expect(getRecentRanges('week', 2, today, rule)).toEqual([
    {
      start: '2026-12-06',
      end: '2026-12-12',
      name: '12/6 ~ 12/12',
      shortName: '12/6',
    },
    {
      start: '2026-12-13',
      end: '2026-12-19',
      name: '12/13 ~ 12/19',
      shortName: '12/13',
    },
  ])
  expect(
    getRecentRanges('month', 12, today, rule).map(({ start }) => start),
  ).toContain('2026-01-01')
  expect(getRecentRanges('year', 2, today, rule)[0]).toMatchObject({
    start: '2025-01-01',
    end: '2025-12-31',
    name: '2025년',
  })
})

it('월 시작일이 25일이면 12월 26일은 다음 해에 든다', () => {
  const [range] = getRecentRanges('year', 1, '2026-12-26', {
    ...rule,
    monthStartDay: 25,
  })
  expect(range).toMatchObject({
    name: '2027년',
    start: '2026-12-25',
    end: '2027-12-24',
  })
})

it('대부분 적은 기간만 평균에 넣는다', () => {
  const november = { start: '2026-11-01', end: '2026-11-30' }
  expect(isCovered(november, undefined)).toBe(false)
  expect(isCovered(november, '2026-12-01')).toBe(false)
  expect(isCovered(november, '2026-11-15')).toBe(false)
  expect(isCovered(november, '2026-11-03')).toBe(true)
  expect(isCovered(november, '2025-01-01')).toBe(true)
  expect(average([])).toBeUndefined()
  expect(average([1, 2])).toBe(2)
})

it('반복되는 돈은 속도에서 빼고 예정 지출로만 더한다', () => {
  const input = {
    unit: 'month',
    range: { start: '2026-12-01', end: '2026-12-31' },
    today,
    firstDate: '2026-01-01',
    spent: 640_000,
    recurring: 500_000,
    scheduled: 30_000,
  } as const
  // 14일 동안 140,000원 → 하루 10,000원씩 남은 17일
  expect(projectExpense(input)).toBe(640_000 + 170_000 + 30_000)
  // 11일에 쓰기 시작했으면 4일 동안 쓴 속도로 본다
  expect(projectExpense({ ...input, firstDate: '2026-12-11' })).toBe(
    640_000 + 595_000 + 30_000,
  )
  expect(projectExpense({ ...input, firstDate: '2026-12-12' })).toBeUndefined()
  expect(projectExpense({ ...input, today: '2026-12-31' })).toBe(670_000)
})
