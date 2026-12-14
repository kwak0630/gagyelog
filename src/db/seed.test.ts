import { expect, it } from 'vitest'
import { createSeedData } from './seed'

it('기본 데이터의 id는 겹치지 않고 만들 때마다 같다', () => {
  const ids = () =>
    Object.values(createSeedData()).flatMap((rows) => rows.map(({ id }) => id))
  expect(new Set(ids()).size).toBe(ids().length)
  expect(ids()).toEqual(ids())
  for (const id of ids())
    expect(id).toMatch(
      /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-8[\da-f]{3}-[\da-f]{12}$/,
    )
})

it('기본 계좌는 있는 그룹에 속한다', () => {
  const { accounts, accountGroups } = createSeedData()
  const groupIds = accountGroups.map(({ id }) => id)
  for (const { groupId } of accounts) expect(groupIds).toContain(groupId)
})
