import { useLiveQuery } from 'dexie-react-hooks'
import { addDays, differenceInCalendarDays } from 'date-fns'
import { useState } from 'react'
import { ConfirmSheet } from '@/components/common/ConfirmSheet'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { getTemplateAmount, getTemplateTitle } from '@/features/transaction'
import {
  emptyTrash,
  restoreFromTrash,
  TRASH_DAYS,
  type TrashType,
} from '@/features/trash'
import { showToast, showUndoToast } from '@/lib/toast'

interface TrashItem {
  type: TrashType
  id: string
  title: string
  detail: string
  deletedAt: number
}

export function TrashPage() {
  const [limit, setLimit] = useState(100)
  const [isConfirming, setConfirming] = useState(false)
  const items = useLiveQuery(loadTrash)
  const hasPurgeable = items?.some(({ type }) => !isKept(type))

  const restore = ({ type, id }: TrashItem) =>
    restoreFromTrash(type, id).then(
      (undo) => showUndoToast('되살렸어요.', undo),
      () => showToast('되살리지 못했어요.'),
    )

  return (
    <div className="space-y-4">
      <PageHeader title="휴지통" backTo="/more">
        {hasPurgeable && (
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            비우기
          </Button>
        )}
      </PageHeader>
      <p className="text-ink-muted">
        {items?.length === 0
          ? '휴지통이 비어 있어요.'
          : `지운 지 ${TRASH_DAYS}일이 지나면 완전히 사라져요.`}
      </p>
      {items && items.length > 0 && (
        <ul
          aria-label="지운 항목"
          className="divide-y divide-line rounded-lg bg-surface px-4"
        >
          {items.slice(0, limit).map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block break-words">{item.title}</span>
                <span className="block text-caption text-ink-muted tabular-nums">
                  {item.detail} · {getRemaining(item)}
                </span>
              </span>
              <Button
                variant="ghost"
                aria-label={`${item.title} 되살리기`}
                onClick={() => void restore(item)}
              >
                되살리기
              </Button>
            </li>
          ))}
        </ul>
      )}
      {items && items.length > limit && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setLimit(limit + 100)}
        >
          더 보기
        </Button>
      )}
      <ConfirmSheet
        open={isConfirming}
        onOpenChange={setConfirming}
        title="휴지통을 비울까요?"
        confirmLabel="비우기"
        onConfirm={() =>
          emptyTrash().then(
            () => showToast('휴지통을 비웠어요.'),
            () => showToast('비우지 못했어요.'),
          )
        }
      >
        <p>
          지운 내역과 반복 거래가 완전히 사라지고, 되돌릴 수 없어요. 지운 계좌와
          분류는 남아 있는 내역에 이름을 보여주기 위해 그대로 둬요.
        </p>
      </ConfirmSheet>
    </div>
  )
}

/** 남아 있는 내역이 이름을 보여줄 때 쓰는 것은 지우지 않는다. */
const isKept = (type: TrashType) => type === 'account' || type === 'category'

function getRemaining({ type, deletedAt }: TrashItem): string {
  if (isKept(type)) return '계속 보관해요'
  const days = differenceInCalendarDays(
    addDays(deletedAt, TRASH_DAYS),
    new Date(),
  )
  return days > 0 ? `${days}일 남음` : '곧 사라져요'
}

async function loadTrash(): Promise<TrashItem[]> {
  const [categories, transactions, rules, favorites, accounts] =
    await Promise.all([
      db.categories.toArray(),
      db.transactions.filter((t) => Boolean(t.deletedAt)).toArray(),
      db.recurringRules.filter((r) => Boolean(r.deletedAt)).toArray(),
      db.favorites.filter((f) => Boolean(f.deletedAt)).toArray(),
      db.accounts.filter((a) => Boolean(a.deletedAt)).toArray(),
    ])
  return [
    ...transactions.map((t) => ({
      type: 'transaction' as const,
      id: t.id,
      title:
        t.kind === 'adjust' ? '잔액 보정' : getTemplateTitle(t, categories),
      detail: `${t.date.replaceAll('-', '.')} · ${getTemplateAmount(t)}`,
      deletedAt: t.deletedAt ?? 0,
    })),
    ...rules.map((r) => ({
      type: 'rule' as const,
      id: r.id,
      title: getTemplateTitle(r.template, categories),
      detail: `반복 거래 · ${getTemplateAmount(r.template)}`,
      deletedAt: r.deletedAt ?? 0,
    })),
    ...favorites.map((f) => ({
      type: 'favorite' as const,
      id: f.id,
      title: getTemplateTitle(f.template, categories),
      detail: `빠른 입력 · ${getTemplateAmount(f.template)}`,
      deletedAt: f.deletedAt ?? 0,
    })),
    ...accounts.map((a) => ({
      type: 'account' as const,
      id: a.id,
      title: a.name,
      detail: '계좌',
      deletedAt: a.deletedAt ?? 0,
    })),
    ...categories
      .filter((c) => c.deletedAt)
      .map((c) => ({
        type: 'category' as const,
        id: c.id,
        title: c.name,
        detail: '분류',
        deletedAt: c.deletedAt ?? 0,
      })),
  ].sort((a, b) => b.deletedAt - a.deletedAt)
}
