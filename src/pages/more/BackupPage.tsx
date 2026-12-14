import { format } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { ConfirmSheet } from '@/components/common/ConfirmSheet'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { SETTINGS_ID } from '@/db/seed'
import { toDateString } from '@/domain/date'
import { formatMoney } from '@/domain/money'
import {
  countTransactions,
  createBackup,
  markBackedUp,
  parseBackup,
  readSnapshot,
  restoreBackup,
  saveFile,
  toCsv,
  type Backup,
} from '@/features/backup'
import { showToast, showUndoToast } from '@/lib/toast'

const formatTime = (time: number) => format(time, 'yyyy.MM.dd HH:mm')

export function BackupPage() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Backup>()
  const [isConfirming, setConfirming] = useState(false)
  const data = useLiveQuery(async () => ({
    lastBackupAt: (await db.settings.get(SETTINGS_ID))?.lastBackupAt,
    count: await db.transactions.filter((t) => !t.deletedAt).count(),
    snapshots: (await db.snapshots.toArray()).sort(
      (a, b) => b.createdAt - a.createdAt,
    ),
  }))

  async function run(message: string, action: () => Promise<void>) {
    if (isBusy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch {
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  const exportBackup = () =>
    run('백업 파일을 만들지 못했어요.', async () => {
      const backup = await createBackup()
      const isSaved = await saveFile(
        `gagyelog-${toDateString(new Date())}.gagyelog`,
        JSON.stringify(backup),
        'application/octet-stream',
      )
      if (!isSaved) return
      await markBackedUp(backup.createdAt)
      showToast('백업 파일을 만들었어요.')
    })

  const exportCsv = () =>
    run('파일을 만들지 못했어요.', async () => {
      const [transactions, accounts, categories, tags] = await Promise.all([
        db.transactions.toArray(),
        db.accounts.toArray(),
        db.categories.toArray(),
        db.tags.toArray(),
      ])
      await saveFile(
        `gagyelog-${toDateString(new Date())}.csv`,
        toCsv({ transactions, accounts, categories, tags }),
        'text/csv',
      )
    })

  const select = (read: () => Promise<ReturnType<typeof parseBackup>>) =>
    run('파일을 읽지 못했어요.', async () => {
      const parsed = await read()
      if (!parsed.ok) {
        setError(parsed.message)
        return
      }
      setSelected(parsed.backup)
      setConfirming(true)
    })

  async function restore() {
    if (!selected) return
    try {
      showUndoToast('장부를 복원했어요.', await restoreBackup(selected))
    } catch {
      setError('복원하지 못했어요. 지금 장부는 그대로예요.')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="백업과 복원" backTo="/more" />
      <p role="alert" className="text-label text-expense empty:hidden">
        {error}
      </p>

      <section className="space-y-3 rounded-lg bg-surface p-4">
        <h2 className="font-semibold">파일로 백업</h2>
        <p className="text-label text-ink-muted">
          장부는 이 기기에만 있어요. 백업 파일을 드라이브나 컴퓨터에 보관해 두면
          휴대폰을 바꾸거나 잃어버려도 되살릴 수 있어요.
        </p>
        <p className="text-label tabular-nums">
          {data &&
            (data.lastBackupAt
              ? `마지막 백업 ${formatTime(data.lastBackupAt)}`
              : '아직 백업하지 않았어요.')}
        </p>
        <Button
          className="w-full"
          disabled={isBusy}
          onClick={() => void exportBackup()}
        >
          백업 파일 만들기
        </Button>
        <Button
          variant="secondary"
          className="w-full"
          disabled={isBusy}
          onClick={() => fileInput.current?.click()}
        >
          백업 파일에서 복원
        </Button>
        {/* 아이폰은 모르는 확장자를 고르지 못하게 막아서 accept를 두지 않는다. */}
        <input
          ref={fileInput}
          type="file"
          aria-label="백업 파일"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            // 같은 파일을 다시 골라도 알 수 있게 비운다.
            e.target.value = ''
            if (file) void select(async () => parseBackup(await file.text()))
          }}
        />
      </section>

      <section className="space-y-3 rounded-lg bg-surface p-4">
        <h2 className="font-semibold">엑셀로 보기</h2>
        <p className="text-label text-ink-muted">
          모든 내역을 엑셀에서 열리는 CSV로 만들어요. 이 파일로는 복원할 수
          없어요.
        </p>
        <Button
          variant="secondary"
          className="w-full"
          disabled={isBusy}
          onClick={() => void exportCsv()}
        >
          CSV 내보내기
        </Button>
      </section>

      <section
        aria-label="자동 저장본"
        className="rounded-lg bg-surface p-4 pb-2"
      >
        <h2 className="font-semibold">자동 저장본</h2>
        <p className="text-label text-ink-muted">
          하루에 한 번, 최근 7개까지 이 기기에 남겨요. 앱을 지우면 함께 사라지니
          파일 백업도 꼭 해 주세요.
        </p>
        <ul className="mt-2 divide-y divide-line">
          {data?.snapshots.map(
            ({ id, createdAt, reason, transactionCount }) => (
              <li key={id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 tabular-nums">
                  <span className="block">{formatTime(createdAt)}</span>
                  <span className="text-caption text-ink-muted">
                    내역 {formatMoney(transactionCount)}건
                    {reason === 'restore' && ' · 복원하기 전 상태'}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  aria-label={`${formatTime(createdAt)} 저장본으로 되돌리기`}
                  disabled={isBusy}
                  onClick={() => void select(() => readSnapshot(id))}
                >
                  되돌리기
                </Button>
              </li>
            ),
          )}
        </ul>
      </section>

      <ConfirmSheet
        open={isConfirming}
        onOpenChange={setConfirming}
        title="장부를 바꿀까요?"
        confirmLabel="복원하기"
        onConfirm={restore}
      >
        {selected && (
          <div className="space-y-2">
            <p className="tabular-nums">
              {formatTime(selected.createdAt)}에 저장한 장부로 바꿔요. 내역{' '}
              {formatMoney(countTransactions(selected))}건이 들어 있어요.
            </p>
            <p className="text-label text-ink-muted tabular-nums">
              지금 있는 내역 {formatMoney(data?.count ?? 0)}건은 사라져요.
              마음이 바뀌면 아래 자동 저장본에서 되돌릴 수 있어요.
            </p>
          </div>
        )}
      </ConfirmSheet>
    </div>
  )
}
