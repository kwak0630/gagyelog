import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { createElement, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { SummaryCard } from '@/components/common/SummaryCard'
import { ListCard } from '@/components/common/TransactionRow'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { formatMoney } from '@/domain/money'
import { AccountSheet } from '@/features/assets'
import { getIcon } from '@/lib/icons'
import { useToday } from '@/lib/useToday'
import { buildAssets, type AccountSummary } from './assetSummary'

export function AssetsPage() {
  const today = useToday()
  const [isSheetOpen, setSheetOpen] = useState(false)
  const assets = useLiveQuery(async () => {
    const [groups, accounts, transactions] = await Promise.all([
      db.accountGroups.toArray(),
      db.accounts.toArray(),
      db.transactions.toArray(),
    ])
    return buildAssets({ groups, accounts, transactions }, today)
  }, [today])

  return (
    <div className="space-y-4">
      <PageHeader title="자산" />
      {assets && (
        <>
          <SummaryCard
            label="순자산"
            amount={assets.total.netWorth}
            meta={[
              `자산 ${formatMoney(assets.total.assets)}원`,
              `부채 ${formatMoney(assets.total.liabilities)}원`,
            ]}
          />
          {assets.groups.map(({ group, items, total }) => (
            <ListCard
              key={group.id}
              title={group.name}
              aside={`${formatMoney(total)}원`}
            >
              {items.map((item) => (
                <AccountRow key={item.account.id} item={item} />
              ))}
            </ListCard>
          ))}
          {assets.hidden.length > 0 && (
            <details className="rounded-lg bg-surface px-4 py-1">
              <summary className="min-h-tap cursor-pointer content-center text-ink-muted">
                숨긴 계좌 {assets.hidden.length}개
              </summary>
              <ul className="divide-y divide-line">
                {assets.hidden.map((item) => (
                  <AccountRow key={item.account.id} item={item} />
                ))}
              </ul>
            </details>
          )}
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => setSheetOpen(true)}
          >
            <Plus aria-hidden />
            계좌 추가
          </Button>
        </>
      )}
      <AccountSheet open={isSheetOpen} onOpenChange={setSheetOpen} />
    </div>
  )
}

function AccountRow({ item }: { item: AccountSummary }) {
  const { account, balance, payment } = item
  const meta = [
    payment &&
      payment.amount > 0 &&
      `${Number(payment.paymentDate.slice(8))}일에 ${formatMoney(payment.amount)}원 결제`,
    !account.includeInTotal && '합계에서 뺐어요',
  ].filter(Boolean)
  return (
    <li>
      <Link
        to={`/assets/${account.id}`}
        className="flex min-h-tap items-center gap-3 py-3"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-muted">
          {createElement(getIcon(account.icon), {
            'aria-hidden': true,
            className: 'size-5',
            strokeWidth: 1.8,
          })}
        </span>
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
          <span className="min-w-0 break-words">{account.name}</span>
          <span className="text-amount whitespace-nowrap tabular-nums">
            {formatMoney(balance)}원
          </span>
          {meta.length > 0 && (
            <span className="w-full text-caption text-ink-muted tabular-nums">
              {meta.join(' · ')}
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}
