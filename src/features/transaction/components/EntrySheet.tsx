import { format } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { BottomSheet } from '@/components/common/BottomSheet'
import { db } from '@/db/db'
import { toDateString } from '@/domain/date'
import type { Account, Transaction } from '@/domain/model'
import { getNextDate, toRepeatChoice } from '@/features/recurring'
import { useUiStore, type EntrySheetTarget } from '@/stores/uiStore'
import {
  changeCurrency,
  createDraft,
  draftFromTemplate,
  draftFromTransaction,
  type EntryDraft,
} from '../lib/entryDraft'
import { takeKeptDraft } from '../lib/draftMemory'
import type { EntryTarget } from '../lib/saveEntry'
import { AdjustmentDetail } from './AdjustmentDetail'
import { EntryForm } from './EntryForm'

const HISTORY_SIZE = 500
const TITLES: Record<EntrySheetTarget['type'], string> = {
  new: '직접 입력',
  transaction: '내역 수정',
  rule: '반복 거래 수정',
}

/** 앱 셸에 하나만 두고 uiStore로 연다. */
export function EntrySheet() {
  const { isOpen, target, session } = useUiStore((state) => state.entrySheet)
  const close = useUiStore((state) => state.closeEntrySheet)

  return (
    <BottomSheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) close()
      }}
      title={TITLES[target.type]}
    >
      <EntryLoader key={session} target={target} onClose={close} />
    </BottomSheet>
  )
}

interface EntryLoaderProps {
  target: EntrySheetTarget
  onClose: () => void
}

function EntryLoader({ target, onClose }: EntryLoaderProps) {
  const data = useLiveQuery(() => loadEntry(target), [target])
  if (!data) return null
  if (!data.entry) {
    return <p className="pb-4 text-ink-muted">이미 없는 내역이에요.</p>
  }
  const { entry, ...options } = data
  if (entry.type === 'adjustment') {
    return (
      <AdjustmentDetail
        transaction={entry.transaction}
        accountName={
          options.accounts.find(({ id }) => id === entry.transaction.accountId)
            ?.name
        }
        onClose={onClose}
      />
    )
  }
  return (
    <EntryForm
      {...options}
      target={entry.target}
      initialDraft={entry.draft}
      freshDraft={entry.freshDraft}
      onClose={onClose}
    />
  )
}

async function loadEntry(sheetTarget: EntrySheetTarget) {
  const [accounts, accountGroups, categories, history] = await Promise.all([
    db.accounts.toArray(),
    db.accountGroups.toArray(),
    db.categories.toArray(),
    db.transactions.orderBy('date').reverse().limit(HISTORY_SIZE).toArray(),
  ])
  const byOrder = (a: { order: number }, b: { order: number }) =>
    a.order - b.order
  accounts.sort(byOrder)
  const cardGroupIds = accountGroups
    .filter(({ type }) => type === 'card')
    .map(({ id }) => id)

  return {
    accounts,
    cardIds: new Set(
      accounts
        .filter(({ groupId }) => cardGroupIds.includes(groupId))
        .map(({ id }) => id),
    ),
    categories: categories.sort(byOrder),
    history,
    entry: await loadDraft(sheetTarget, accounts, history),
  }
}

type LoadedEntry =
  | {
      type: 'form'
      target: EntryTarget
      draft: EntryDraft
      /** 닫았던 초안을 이어 적으면 새로 쓸 때의 초안 */
      freshDraft?: EntryDraft
    }
  | { type: 'adjustment'; transaction: Transaction }

async function loadDraft(
  sheetTarget: EntrySheetTarget,
  accounts: Account[],
  history: Transaction[],
): Promise<LoadedEntry | undefined> {
  switch (sheetTarget.type) {
    case 'new': {
      const fresh = createNewDraft(accounts, history, sheetTarget)
      const kept = sheetTarget.transfer ? undefined : takeKeptDraft()
      if (!kept) return { type: 'form', target: { type: 'new' }, draft: fresh }
      return {
        type: 'form',
        target: { type: 'new' },
        // 달력의 날짜나 계좌 화면에서 열었으면 그 값은 새로 따른다.
        draft: {
          ...kept,
          ...(sheetTarget.date && { date: fresh.date, time: fresh.time }),
          ...(sheetTarget.accountId && { accountId: fresh.accountId }),
        },
        freshDraft: fresh,
      }
    }
    case 'transaction': {
      const transaction = await db.transactions.get(sheetTarget.id)
      if (!transaction) return undefined
      if (transaction.kind === 'adjust') {
        return { type: 'adjustment', transaction }
      }
      const tagNames = await getTagNames(transaction.tagIds)
      return {
        type: 'form',
        target: { type: 'transaction', transaction },
        draft: draftFromTransaction(transaction, tagNames),
      }
    }
    case 'rule': {
      const rule = await db.recurringRules.get(sheetTarget.id)
      if (!rule) return undefined
      const tagNames = await getTagNames(rule.template.tagIds)
      return {
        type: 'form',
        target: { type: 'rule', rule },
        draft: {
          ...draftFromTemplate(
            rule.template,
            getNextDate(rule) ?? '',
            tagNames,
          ),
          repeat: toRepeatChoice(rule),
        },
      }
    }
  }
}

async function getTagNames(ids: string[]): Promise<string[]> {
  const tags = await db.tags.bulkGet(ids)
  return tags.flatMap((tag) => (tag && !tag.deletedAt ? [tag.name] : []))
}

function createNewDraft(
  accounts: Account[],
  history: Transaction[],
  { date, accountId, transfer }: Extract<EntrySheetTarget, { type: 'new' }>,
): EntryDraft {
  const usable = accounts.filter((a) => !a.isHidden && !a.deletedAt)
  // 가장 최근에 적은 거래의 계좌를 기본값으로 쓴다.
  const latest = history.reduce<Transaction | undefined>(
    (a, b) => (a && a.createdAt >= b.createdAt ? a : b),
    undefined,
  )
  const account =
    accounts.find(({ id, deletedAt }) => id === accountId && !deletedAt) ??
    usable.find(({ id }) => id === latest?.accountId) ??
    usable[0]
  const now = new Date()
  const today = toDateString(now)
  // 다른 날에 쓴 시각은 알 수 없으니 비워 둔다.
  const time = !date || date === today ? format(now, 'HH:mm') : ''
  const draft = createDraft(date ?? today, time, account?.id ?? '')
  if (transfer) {
    return {
      ...draft,
      kind: 'transfer',
      expression: String(transfer.amount),
      content: '카드 대금',
      accountId: usable.find(({ id }) => id === transfer.accountId)?.id ?? '',
      toAccountId: transfer.toAccountId,
    }
  }
  return changeCurrency(draft, account?.defaultCurrency ?? 'KRW')
}
