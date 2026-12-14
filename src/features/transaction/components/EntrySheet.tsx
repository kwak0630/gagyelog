import { format } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { BottomSheet } from '@/components/common/BottomSheet'
import { db } from '@/db/db'
import { toDateString } from '@/domain/date'
import { useUiStore } from '@/stores/uiStore'
import { createDraft, draftFromTransaction } from '../lib/entryDraft'
import { EntryForm } from './EntryForm'

const HISTORY_SIZE = 500

/** 앱 셸에 하나만 두고 uiStore로 연다. */
export function EntrySheet() {
  const { isOpen, transactionId, session } = useUiStore(
    (state) => state.entrySheet,
  )
  const close = useUiStore((state) => state.closeEntrySheet)

  return (
    <BottomSheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) close()
      }}
      title={transactionId ? '내역 수정' : '직접 입력'}
    >
      <EntryLoader
        key={session}
        transactionId={transactionId}
        onClose={close}
      />
    </BottomSheet>
  )
}

interface EntryLoaderProps {
  transactionId?: string
  onClose: () => void
}

function EntryLoader({ transactionId, onClose }: EntryLoaderProps) {
  const data = useLiveQuery(async () => {
    const [accounts, categories, history, transaction] = await Promise.all([
      db.accounts.toArray(),
      db.categories.toArray(),
      db.transactions.orderBy('date').reverse().limit(HISTORY_SIZE).toArray(),
      transactionId ? db.transactions.get(transactionId) : undefined,
    ])
    const byOrder = (a: { order: number }, b: { order: number }) =>
      a.order - b.order
    return {
      accounts: accounts.sort(byOrder),
      categories: categories.sort(byOrder),
      history,
      transaction,
    }
  }, [transactionId])

  if (!data) return null
  if (transactionId && !data.transaction) {
    return <p className="pb-4 text-ink-muted">이미 없는 내역이에요.</p>
  }

  return (
    <EntryForm
      {...data}
      initialDraft={
        data.transaction
          ? draftFromTransaction(data.transaction)
          : createNewDraft(data)
      }
      onClose={onClose}
    />
  )
}

function createNewDraft({
  accounts,
  history,
}: Pick<Parameters<typeof EntryForm>[0], 'accounts' | 'history'>) {
  const usable = accounts.filter((a) => !a.isHidden && !a.deletedAt)
  // 가장 최근에 적은 거래의 계좌를 기본값으로 쓴다.
  const latest = history.reduce<(typeof history)[number] | undefined>(
    (a, b) => (a && a.createdAt >= b.createdAt ? a : b),
    undefined,
  )
  const account = usable.find(({ id }) => id === latest?.accountId) ?? usable[0]
  const now = new Date()
  return createDraft(toDateString(now), format(now, 'HH:mm'), account?.id ?? '')
}
