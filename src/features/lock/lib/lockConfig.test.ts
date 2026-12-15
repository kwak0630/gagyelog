import { beforeEach, expect, it } from 'vitest'
import {
  createLockConfig,
  readLockConfig,
  verifyPin,
  writeLockConfig,
} from './lockConfig'

beforeEach(() => localStorage.clear())

it('비밀번호는 소금을 친 해시로만 저장하고 맞는지 확인한다', async () => {
  const config = await createLockConfig('1234')
  expect(JSON.stringify(config)).not.toContain('1234')
  expect(await verifyPin(config, '1234')).toBe(true)
  expect(await verifyPin(config, '4321')).toBe(false)
  // 같은 비밀번호라도 소금이 달라 해시가 다르다.
  expect((await createLockConfig('1234')).pinHash).not.toBe(config.pinHash)
})

it('저장하고 읽고 지운다. 망가진 값은 없는 것으로 본다', async () => {
  expect(readLockConfig()).toBeUndefined()
  const config = await createLockConfig('0000')
  writeLockConfig(config)
  expect(readLockConfig()).toEqual(config)
  writeLockConfig(undefined)
  expect(readLockConfig()).toBeUndefined()
  localStorage.setItem('gagyelog:lock', '{망가짐')
  expect(readLockConfig()).toBeUndefined()
})
