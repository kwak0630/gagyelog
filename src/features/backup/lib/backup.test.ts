import { beforeEach, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { replaceWithSampleData, resetDatabase } from '@/db/sampleData'
import { PROFILE_ID, SETTINGS_ID } from '@/db/seed'
import { toDateString } from '@/domain/date'
import { makeAccount, makeTransaction } from '@/domain/testing'
import { useSettingsStore } from '@/stores/settingsStore'
import { decodeProfile, encodeProfile, parseBackup } from './backupFile'
import {
  createBackup,
  markBackedUp,
  restoreBackup,
  saveDailySnapshot,
  shouldRemindBackup,
} from './backupRepository'
import { toCsv } from './csv'

beforeEach(async () => {
  vi.useRealTimers()
  await resetDatabase()
})

async function exportText() {
  return JSON.stringify(await createBackup())
}
function parse(text: string) {
  const parsed = parseBackup(text)
  if (!parsed.ok) throw new Error(parsed.message)
  return parsed.backup
}

it('내보낸 파일로 다른 장부를 그대로 되살리고, 되돌릴 수 있다', async () => {
  await replaceWithSampleData(toDateString(new Date()))
  useSettingsStore.getState().updateAppearance({ pointColor: 'sage' })
  const before = await createBackup()
  const text = JSON.stringify(before)

  await resetDatabase()
  useSettingsStore.getState().updateAppearance({ pointColor: 'mustard' })
  await db.transactions.add(makeTransaction({ ...createEntity(), amount: 1 }))

  const undo = await restoreBackup(parse(text))
  const after = await createBackup()
  expect(after.data).toEqual(JSON.parse(text).data)
  expect(after.appearance).toEqual(before.appearance)
  expect((await db.snapshots.toArray()).map((s) => s.reason)).toEqual([
    'restore',
  ])

  await undo()
  expect((await db.transactions.toArray()).map((t) => t.amount)).toEqual([1])
})

it('복원하다 실패하면 지금 장부가 그대로 남는다', async () => {
  await db.transactions.add(makeTransaction({ amount: 1 }))
  const backup = await createBackup()
  // 겹치는 id는 parseBackup이 거르지만, 저장 단계에서 실패하는 상황을 만든다
  backup.data.profiles = [...backup.data.profiles, ...backup.data.profiles]
  await expect(restoreBackup(backup)).rejects.toThrow()
  expect(await db.transactions.count()).toBe(1)
  expect(await db.accounts.count()).toBe(2)
})

it('쓸 수 없는 파일은 이유를 알리고 거절한다', async () => {
  await db.transactions.add(makeTransaction({ amount: 1_000 }))
  const text = await exportText()
  const change = (edit: (file: ReturnType<typeof parse>) => void) => {
    const file = JSON.parse(text)
    edit(file)
    return parseBackup(JSON.stringify(file))
  }
  expect(parseBackup('날짜,금액')).toMatchObject({
    message: /백업 파일이 아니/,
  })
  expect(parseBackup('{"app":"other","data":{}}').ok).toBe(false)
  expect(change((f) => (f.version = 99))).toMatchObject({
    message: /업데이트/,
  })
  expect(change((f) => (f.data.transactions[0].amount = 10.5)).ok).toBe(false)
  expect(change((f) => (f.data.transactions[0].date = '어제')).ok).toBe(false)
  expect(
    change((f) => f.data.transactions.push(f.data.transactions[0])).ok,
  ).toBe(false)
  expect(change((f) => (f.data.settings = [])).ok).toBe(false)
  expect(change(() => {}).ok).toBe(true)
})

it('프로필 사진을 글자로 바꿨다가 되돌리고, 깨진 사진은 버린다', async () => {
  const entity = createEntity(PROFILE_ID)
  const avatar = new Blob([new Uint8Array([1, 2, 255])], { type: 'image/webp' })
  const encoded = await encodeProfile({ ...entity, name: '샐리', avatar })
  expect(encoded.avatar).toBe('data:image/webp;base64,AQL/')
  const decoded = decodeProfile(encoded).avatar as Blob
  expect([decoded.type, decoded.size]).toEqual(['image/webp', 3])
  expect(
    decodeProfile({ ...encoded, avatar: 'data:text/html;base64,AQL/' }),
  ).not.toHaveProperty('avatar')
})

it('자동 저장본은 하루에 하나, 달라졌을 때만, 7개까지 남긴다', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime('2026-12-01T09:00:00')
  await saveDailySnapshot()
  expect(await db.snapshots.count()).toBe(0)

  for (let day = 1; day <= 10; day++) {
    vi.setSystemTime(new Date(2026, 11, day, 9))
    await db.transactions.add(makeTransaction({ ...createEntity() }))
    await Promise.all([saveDailySnapshot(), saveDailySnapshot()])
    await saveDailySnapshot()
  }
  expect(await db.snapshots.count()).toBe(7)
  const days = (await db.snapshots.toArray()).map(({ createdAt }) =>
    new Date(createdAt).getDate(),
  )
  expect(new Set(days).size).toBe(7)
  expect(await db.snapshotFiles.count()).toBe(7)

  vi.setSystemTime(new Date(2026, 11, 11, 9))
  await saveDailySnapshot()
  const dates = (await db.snapshots.toArray()).map(({ createdAt }) =>
    new Date(createdAt).getDate(),
  )
  expect(Math.max(...dates)).toBe(10)
})

it('백업한 지 오래됐을 때만 알린다', async () => {
  const day = 24 * 60 * 60 * 1000
  const now = 100 * day
  expect(shouldRemindBackup({}, undefined, now)).toBe(false)
  expect(shouldRemindBackup({}, now - 3 * day, now)).toBe(false)
  expect(shouldRemindBackup({}, now - 8 * day, now)).toBe(true)
  expect(shouldRemindBackup({ lastBackupAt: now - 20 * day }, 0, now)).toBe(
    false,
  )
  expect(shouldRemindBackup({ lastBackupAt: now - 40 * day }, 0, now)).toBe(
    true,
  )
  expect(shouldRemindBackup({ backupReminderFrom: now + day }, 0, now)).toBe(
    false,
  )

  await markBackedUp(now)
  expect((await db.settings.get(SETTINGS_ID))?.lastBackupAt).toBe(now)
})

it('CSV는 쉼표와 따옴표를 감싸고 수식을 막는다', () => {
  const csv = toCsv({
    accounts: [makeAccount({ name: '통장, 주' })],
    categories: [],
    tags: [],
    transactions: [
      makeTransaction({
        id: '2',
        amount: -18_778,
        content: '=HYPERLINK("x")',
        memo: '두 줄\n메모',
        fx: {
          currency: 'USD',
          originalAmount: -1349,
          rate: '1392',
          rateDate: '2026-12-14',
          rateSource: 'api',
          status: 'confirmed',
        },
      }),
      makeTransaction({ id: '1', date: '2026-12-01', amount: 500 }),
      makeTransaction({ id: '3', deletedAt: 1 }),
    ],
  })
  expect(csv.startsWith('﻿날짜,')).toBe(true)
  const [, first, second] = csv.split('\r\n')
  expect(first).toBe('2026-12-01,,지출,,,500,"통장, 주",,,,,,,')
  expect(second).toBe(
    '2026-12-14,,지출,"\'=HYPERLINK(""x"")",,-18778,"통장, 주",,,USD,-13.49,1392,,"두 줄\n메모"',
  )
})
