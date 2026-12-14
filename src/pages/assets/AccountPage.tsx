import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { SummaryCard } from '@/components/common/SummaryCard'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { formatMoney } from '@/domain/money'
import { formatPeriod } from '@/domain/period'
import { AccountSheet, AdjustSheet, isDebtType } from '@/features/assets'
import {
  byLatest,
  createEntryRowBuilder,
  DayCard,
  groupByDay,
  loadEntryRowSources,
} from '@/features/transaction'
import { useToday } from '@/lib/useToday'
import { useUiStore } from '@/stores/uiStore'
import { buildAssets, type AccountSummary } from './assetSummary'

const DAYS_PER_PAGE = 30

export function AccountPage() {
  const { id = '' } = useParams()
  const today = useToday()
  const navigate = useNavigate()
  const [limit, setLimit] = useState(DAYS_PER_PAGE)
  const [sheet, setSheet] = useState<'edit' | 'adjust'>()
  const data = useLiveQuery(() => loadAccount(id, today), [id, today])
  if (!data) return null
  if (!data.summary) {
    return (
      <div className="space-y-4">
        <PageHeader title="계좌" backTo="/assets" />
        <p className="text-ink-muted">이미 없는 계좌예요.</p>
      </div>
    )
  }

  const { summary, isDebt, isCard, hasPaymentRule, days } = data
  const { account, balance } = summary
  const closeSheet = () => setSheet(undefined)

  return (
    <div className="space-y-4">
      <PageHeader title={account.name} backTo="/assets">
        <Button variant="ghost" onClick={() => setSheet('edit')}>
          수정
        </Button>
      </PageHeader>
      <SummaryCard
        label={isDebt && balance < 0 ? '갚을 돈' : '잔액'}
        amount={isDebt && balance < 0 ? -balance : balance}
        meta={account.includeInTotal ? [] : ['자산 합계에서 뺐어요']}
        action={{ label: '잔액 맞추기', onClick: () => setSheet('adjust') }}
      />
      {isCard && (
        <CardPayment
          summary={summary}
          today={today}
          hasPaymentRule={hasPaymentRule}
          onEdit={() => setSheet('edit')}
        />
      )}

      {days.slice(0, limit).map((day) => (
        <DayCard key={day.date} day={day} today={today} />
      ))}
      {days.length === 0 && (
        <p className="rounded-lg bg-surface p-4 text-ink-muted">
          아직 이 계좌로 적은 내역이 없어요.
        </p>
      )}
      {days.length > limit && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setLimit(limit + DAYS_PER_PAGE)}
        >
          더 보기
        </Button>
      )}

      <AccountSheet
        open={sheet === 'edit'}
        onOpenChange={closeSheet}
        account={account}
        onDeleted={() => void navigate('/assets', { replace: true })}
      />
      <AdjustSheet
        open={sheet === 'adjust'}
        onOpenChange={closeSheet}
        accountId={account.id}
        balance={balance}
        isDebt={isDebt}
      />
    </div>
  )
}

async function loadAccount(id: string, today: string) {
  const [sources, groups, transactions, rules] = await Promise.all([
    loadEntryRowSources(),
    db.accountGroups.toArray(),
    db.transactions.toArray(),
    db.recurringRules.toArray(),
  ])
  const accounts = sources.accounts.filter((account) => account.id === id)
  const assets = buildAssets({ groups, accounts, transactions }, today)
  const summary = [
    ...assets.groups.flatMap(({ items }) => items),
    ...assets.hidden,
  ].at(0)
  const type = groups.find((g) => g.id === summary?.account.groupId)?.type

  return {
    summary,
    isDebt: isDebtType(type),
    isCard: type === 'card',
    hasPaymentRule: rules.some(
      ({ deletedAt, template }) =>
        !deletedAt &&
        template.kind === 'transfer' &&
        template.toAccountId === id,
    ),
    days: groupByDay(
      transactions
        .filter(
          (t) => !t.deletedAt && (t.accountId === id || t.toAccountId === id),
        )
        .sort(byLatest)
        .map(createEntryRowBuilder(sources, today).fromTransaction),
    ),
  }
}

interface CardPaymentProps {
  summary: AccountSummary
  today: string
  hasPaymentRule: boolean
  onEdit: () => void
}

function CardPayment({
  summary: { account, balance, payment },
  today,
  hasPaymentRule,
  onEdit,
}: CardPaymentProps) {
  const openEntrySheet = useUiStore((state) => state.openEntrySheet)
  if (!payment) {
    return (
      <section
        aria-label="결제 예정"
        className="space-y-2 rounded-lg bg-surface p-4"
      >
        <p className="text-ink-muted">
          마감일과 결제일을 정하면 다음에 낼 돈을 알려 드려요.
        </p>
        <Button variant="secondary" className="w-full" onClick={onEdit}>
          마감일·결제일 정하기
        </Button>
      </section>
    )
  }

  const { amount, carriedOver, paymentDate, usage } = payment
  const later = Math.max(0, -balance - amount)
  const [, month, day] = paymentDate.split('-').map(Number)
  return (
    <section
      aria-label="결제 예정"
      className="space-y-3 rounded-lg bg-surface p-4"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="font-semibold">
            {month}월 {day}일 결제 예정
          </h2>
          <span className="text-title tabular-nums">
            {formatMoney(amount)}원
          </span>
        </div>
        <p className="text-caption text-ink-muted tabular-nums">
          {formatPeriod(usage)} 사용분
          {carriedOver > 0 &&
            ` · 그 전에 안 낸 ${formatMoney(carriedOver)}원 포함`}
          {usage.end >= today && ' · 아직 마감 전이에요'}
          {later > 0 && ` · 그 뒤로 ${formatMoney(later)}원 더 썼어요`}
        </p>
        {hasPaymentRule && (
          <p className="text-caption text-ink-muted">
            반복 거래에 등록한 결제가 있어요. 두 번 적지 않게 확인해 주세요.
          </p>
        )}
      </div>
      {amount > 0 && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() =>
            openEntrySheet({
              type: 'new',
              transfer: {
                accountId: account.paymentAccountId,
                toAccountId: account.id,
                amount,
              },
            })
          }
        >
          카드 대금 냈어요
        </Button>
      )}
    </section>
  )
}
