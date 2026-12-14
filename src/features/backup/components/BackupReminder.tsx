import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '@/db/db'
import { SETTINGS_ID } from '@/db/seed'
import { showToast } from '@/lib/toast'
import {
  shouldRemindBackup,
  snoozeBackupReminder,
} from '../lib/backupRepository'

/** 파일로 백업한 지 오래됐을 때만 나타난다. */
export function BackupReminder() {
  const data = useLiveQuery(async () => {
    // id(UUID v7)는 만든 순서대로 커진다.
    const first = await db.transactions.orderBy('id').first()
    const settings = await db.settings.get(SETTINGS_ID)
    return {
      isNeeded: shouldRemindBackup(settings, first?.createdAt),
      hasBackup: Boolean(settings?.lastBackupAt),
    }
  })
  if (!data?.isNeeded) return null

  return (
    <section aria-label="백업 알림" className="rounded-lg bg-surface p-4 pb-2">
      <p className="font-semibold">
        {data.hasBackup
          ? '백업한 지 한 달이 넘었어요'
          : '아직 장부를 백업하지 않았어요'}
      </p>
      <p className="text-label text-ink-muted">
        장부는 이 기기에만 있어요. 파일로 따로 보관해 두면 안전해요.
      </p>
      <div className="flex gap-4">
        <Link
          to="/more/backup"
          className="flex min-h-tap items-center text-label font-semibold text-primary-text underline"
        >
          백업하기
        </Link>
        <button
          type="button"
          className="min-h-tap text-label text-ink-muted"
          onClick={() =>
            void snoozeBackupReminder().catch(() =>
              showToast('미루지 못했어요.'),
            )
          }
        >
          일주일 뒤에 다시 알림
        </button>
      </div>
    </section>
  )
}
