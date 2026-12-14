import { expect, it } from 'vitest'
import { makeTransaction } from '@/domain/testing'
import { getSuggestions } from './suggest'

it('같은 종류에서 비슷한 내용을 최근 것만 하나씩 찾는다', () => {
  const history = [
    makeTransaction({ id: '1', content: 'Coffee 원두', deletedAt: 1 }),
    makeTransaction({ id: '2', content: 'Coffee 라떼' }),
    makeTransaction({ id: '3', content: 'Coffee 라떼' }),
    makeTransaction({ id: '4', content: 'Coffee 환급', kind: 'income' }),
    makeTransaction({ id: '5', content: '점심' }),
  ]
  const ids = (query: string) =>
    getSuggestions(history, 'expense', query).map(({ id }) => id)
  expect(ids(' coffee')).toEqual(['2'])
  expect(ids('')).toEqual([])
})
