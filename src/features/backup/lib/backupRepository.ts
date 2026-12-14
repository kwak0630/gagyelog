import { subDays } from 'date-fns'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { SETTINGS_ID } from '@/db/seed'
import type { Undo } from '@/db/undo'
import { toDateString } from '@/domain/date'
import type { Settings, Snapshot } from '@/domain/model'
import { generateDueTransactions } from '@/features/recurring'
import { parseAppearance } from '@/features/settings'
import { useSettingsStore } from '@/stores/settingsStore'
import {
  BACKUP_TABLES,
  BACKUP_VERSION,
  decodeProfile,
  encodeProfile,
  parseBackup,
  type Backup,
  type BackupData,
  type ParsedBackup,
} from './backupFile'

export async function createBackup(): Promise<Backup> {
  const tables = BACKUP_TABLES.map((name) => db.table(name))
  // 읽는 도중 바뀐 값이 섞이지 않게 한 트랜잭션에서 읽는다.
  const rows = await db.transaction('r', tables, () =>
    Promise.all(tables.map((table) => table.toArray())),
  )
  const data = Object.fromEntries(
    BACKUP_TABLES.map((name, index) => [name, rows[index]]),
  ) as BackupData
  const profiles = await db.profiles.toArray()
  return {
    app: 'gagyelog',
    version: BACKUP_VERSION,
    createdAt: Date.now(),
    appearance: { ...useSettingsStore.getState().appearance },
    data: { ...data, profiles: await Promise.all(profiles.map(encodeProfile)) },
  }
}

/** 파일로 저장했다고 적어 둔다. 오래되면 홈에서 알려 준다. */
export function markBackedUp(at: number): Promise<number> {
  return db.settings.update(SETTINGS_ID, {
    lastBackupAt: at,
    backupReminderFrom: undefined,
    updatedAt: Date.now(),
  })
}

async function replaceData({ data, appearance }: Backup): Promise<void> {
  const tables = BACKUP_TABLES.map((name) => db.table(name))
  // 하나라도 실패하면 모두 취소되어 지금 장부가 남는다.
  await db.transaction('rw', tables, async () => {
    for (const name of BACKUP_TABLES) {
      const rows =
        name === 'profiles' ? data.profiles.map(decodeProfile) : data[name]
      await db.table(name).clear()
      await db.table(name).bulkAdd(rows)
    }
  })
  if (appearance) {
    useSettingsStore
      .getState()
      .updateAppearance(parseAppearance(JSON.stringify(appearance)))
  }
}

/** 지금 장부를 백업 내용으로 바꾼다. 바꾸기 전 상태는 자동 저장본으로 남긴다. */
export async function restoreBackup(backup: Backup): Promise<Undo> {
  const previous = await createBackup()
  await saveSnapshot('restore', previous)
  await replaceData(backup)
  // 장부는 이미 바뀌었다. 뒷정리가 실패했다고 복원이 실패한 것처럼 알리지 않는다.
  await finishRestore(previous).catch((error: unknown) => console.error(error))
  return () => replaceData(previous)
}

async function finishRestore(previous: Backup): Promise<void> {
  // 파일로 백업한 때는 이 기기의 기록과 백업 파일 중 최근 것을 따른다.
  const { lastBackupAt } = (previous.data.settings[0] ??
    {}) as Partial<Settings>
  const restored = await db.settings.get(SETTINGS_ID)
  const latest = Math.max(lastBackupAt ?? 0, restored?.lastBackupAt ?? 0)
  if (latest > 0) await markBackedUp(latest)

  await generateDueTransactions(toDateString(new Date()))
}

// ── 자동 저장본 ──

const KEEP: Record<Snapshot['reason'], number> = { daily: 7, restore: 3 }

async function saveSnapshot(reason: Snapshot['reason'], backup: Backup) {
  const snapshot: Snapshot = {
    ...createEntity(),
    reason,
    transactionCount: countTransactions(backup),
  }
  await db.transaction('rw', db.snapshots, db.snapshotFiles, async () => {
    await db.snapshots.add(snapshot)
    await db.snapshotFiles.add({
      id: snapshot.id,
      text: JSON.stringify(backup),
    })
    const old = (await db.snapshots.toArray())
      .filter((s) => s.reason === reason)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(KEEP[reason])
      .map(({ id }) => id)
    await db.snapshots.bulkDelete(old)
    await db.snapshotFiles.bulkDelete(old)
  })
}

let running: Promise<void> | undefined

/** 하루에 한 번, 전과 달라졌을 때만 남긴다. 겹쳐 불러도 하나만 만든다. */
export function saveDailySnapshot(): Promise<void> {
  running ??= createDailySnapshot().finally(() => {
    running = undefined
  })
  return running
}

async function createDailySnapshot(): Promise<void> {
  const latest = (await db.snapshots.toArray())
    .filter(({ reason }) => reason === 'daily')
    .sort((a, b) => b.createdAt - a.createdAt)
    .at(0)
  const today = toDateString(new Date())
  if (latest && toDateString(new Date(latest.createdAt)) === today) return

  const backup = await createBackup()
  if (countTransactions(backup) === 0) return
  if (latest) {
    const parsed = await readSnapshot(latest.id)
    const isSame =
      parsed.ok &&
      JSON.stringify(parsed.backup.data) === JSON.stringify(backup.data)
    if (isSame) return
  }
  await saveSnapshot('daily', backup)
}

export async function readSnapshot(id: string): Promise<ParsedBackup> {
  const file = await db.snapshotFiles.get(id)
  return file
    ? parseBackup(file.text)
    : { ok: false, message: '이미 없는 저장본이에요.' }
}

export const countTransactions = ({ data }: Backup): number =>
  data.transactions.filter(({ deletedAt }) => !deletedAt).length

// ── 백업 알림 ──

const REMIND_AFTER_DAYS = 30
const FIRST_REMIND_AFTER_DAYS = 7
const SNOOZE_DAYS = 7

/** @param firstEntryAt 처음 내역을 적은 때. 없으면 지킬 것이 없어 알리지 않는다. */
export function shouldRemindBackup(
  settings: Pick<Settings, 'lastBackupAt' | 'backupReminderFrom'> | undefined,
  firstEntryAt: number | undefined,
  now = Date.now(),
): boolean {
  if (!settings || firstEntryAt === undefined) return false
  const { lastBackupAt, backupReminderFrom = 0 } = settings
  if (now < backupReminderFrom) return false
  return lastBackupAt
    ? lastBackupAt < subDays(now, REMIND_AFTER_DAYS).getTime()
    : firstEntryAt < subDays(now, FIRST_REMIND_AFTER_DAYS).getTime()
}

export function snoozeBackupReminder(): Promise<number> {
  return db.settings.update(SETTINGS_ID, {
    backupReminderFrom: subDays(Date.now(), -SNOOZE_DAYS).getTime(),
    updatedAt: Date.now(),
  })
}
