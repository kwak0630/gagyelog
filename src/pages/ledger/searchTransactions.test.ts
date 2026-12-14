import { expect, it } from 'vitest'
import { makeAccount, makeTransaction } from '@/domain/testing'
import { searchTransactions } from './searchTransactions'

const tag = { createdAt: 0, updatedAt: 0, deviceId: 'test' }
const sources = {
  accounts: [makeAccount({})],
  categories: [],
  tags: [
    { ...tag, id: 'trip', name: '여행' },
    { ...tag, id: 'old', name: '지운태그', deletedAt: 1 },
  ],
  transactions: [
    makeTransaction({ id: 'a', content: 'Cafe 라떼', amount: 4_500 }),
    makeTransaction({
      id: 'b',
      content: '숙소',
      amount: 90_000,
      tagIds: ['trip', 'old'],
    }),
    makeTransaction({
      id: 'c',
      content: '여행 책',
      memo: '선물',
      amount: -4_500,
    }),
    makeTransaction({ id: 'd', content: '라떼', deletedAt: 1 }),
  ],
}

it.each([
  ['', []],
  ['  ', []],
  ['cafe', ['a']],
  ['라떼'.normalize('NFD'), ['a']],
  ['여행', ['b', 'c']],
  ['#여행', ['b']],
  ['#지운', []],
  ['여행 선물', ['c']],
  ['4,500원', ['a', 'c']],
  ['450', []],
  ['통장 숙소', ['b']],
])('%j로 찾으면 %j', (query, ids) => {
  expect(searchTransactions(sources, query).map(({ id }) => id)).toEqual(ids)
})
