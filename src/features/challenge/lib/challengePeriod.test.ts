import { expect, it } from 'vitest'
import { getChallengePeriod } from './challengePeriod'

it('주 시작 요일을 따라 이번 주·다음 주·이번 달을 정한다', () => {
  // 2026-12-16은 수요일
  expect(getChallengePeriod('thisWeek', '2026-12-16', 1)).toEqual({
    startDate: '2026-12-14',
    endDate: '2026-12-20',
  })
  expect(getChallengePeriod('thisWeek', '2026-12-16', 0)).toEqual({
    startDate: '2026-12-13',
    endDate: '2026-12-19',
  })
  expect(getChallengePeriod('nextWeek', '2026-12-16', 1)).toEqual({
    startDate: '2026-12-21',
    endDate: '2026-12-27',
  })
  expect(getChallengePeriod('thisMonth', '2026-12-16', 1)).toEqual({
    startDate: '2026-12-01',
    endDate: '2026-12-31',
  })
})
