import { useState } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { SummaryCard } from '@/components/common/SummaryCard'
import { ListCard, TransactionRow } from '@/components/common/TransactionRow'
import { formatMoney, formatTransactionAmount } from '@/domain/money'
import type { Period } from '@/domain/period'
import { BudgetSheet } from '@/features/budget'
import { QuickFavorites } from '@/features/transaction'
import { getIcon } from '@/lib/icons'
import { useUiStore } from '@/stores/uiStore'
import type { HomeRow, HomeSummary } from './homeSummary'
import { useHome } from './useHome'

const MAX_UPCOMING = 3

export function HomePage() {
  const home = useHome()
  const [isBudgetSheetOpen, setBudgetSheetOpen] = useState(false)
  const openEntrySheet = useUiStore((state) => state.openEntrySheet)
  // IndexedDB는 금방 읽히므로 로딩 표시가 번쩍이지 않게 비워 둔다.
  if (!home) return <title>홈 · 가계log</title>

  const { profileName, period, monthStartDay, summary } = home
  const { upcoming, today } = summary
  const getOnClick = ({ target }: HomeRow) =>
    target ? () => openEntrySheet(target) : undefined

  return (
    <div className="space-y-4">
      <title>홈 · 가계log</title>
      <header className="flex min-h-tap items-center gap-3 pt-2">
        <Avatar name={profileName} />
        <div>
          <h1 className="text-title-lg">{Number(period.month.slice(5))}월</h1>
          <p className="text-caption text-ink-muted">
            {monthStartDay === 1 ? '개인 가계부' : formatPeriod(period)}
          </p>
        </div>
      </header>

      <BudgetSummary
        summary={summary}
        onEdit={() => setBudgetSheetOpen(true)}
      />
      <QuickFavorites />

      {upcoming.length > 0 && (
        <ListCard title="다가오는 결제" aside={`${upcoming.length}건`}>
          {upcoming.slice(0, MAX_UPCOMING).map((row) => (
            <TransactionRow
              key={row.id}
              icon={`${Number(row.date.slice(8))}일`}
              title={row.title}
              meta={row.meta}
              kind={row.kind}
              amount={row.amount}
              isEstimated={row.isEstimated}
              onClick={getOnClick(row)}
              isScheduled
            />
          ))}
        </ListCard>
      )}

      {today.rows.length > 0 ? (
        <ListCard
          title="오늘"
          aside={`${formatTransactionAmount('expense', today.spent)}원`}
        >
          {today.rows.map((row) => (
            <TransactionRow
              key={row.id}
              icon={getIcon(row.iconName)}
              title={row.title}
              meta={row.meta}
              kind={row.kind}
              amount={row.amount}
              isEstimated={row.isEstimated}
              onClick={getOnClick(row)}
            />
          ))}
        </ListCard>
      ) : (
        <section aria-label="오늘" className="rounded-lg bg-surface p-4">
          <h2 className="text-body font-semibold">오늘</h2>
          <p className="mt-1 text-ink-muted">
            아직 적은 내역이 없어요. + 버튼으로 적어 보세요.
          </p>
        </section>
      )}

      <BudgetSheet
        open={isBudgetSheetOpen}
        onOpenChange={setBudgetSheetOpen}
        period={period}
        monthStartDay={monthStartDay}
      />
    </div>
  )
}

interface BudgetSummaryProps {
  summary: HomeSummary
  onEdit: () => void
}

function BudgetSummary({ summary, onEdit }: BudgetSummaryProps) {
  const { spent, budget, pace } = summary
  if (budget === undefined) {
    return (
      <SummaryCard
        label="이번 달 지출"
        amount={spent}
        meta={['아직 정한 예산이 없어요', `${pace.daysLeft}일 남음`]}
        action={{ label: '예산 정하기', onClick: onEdit }}
      />
    )
  }
  return (
    <SummaryCard
      label="이번 달 지출"
      amount={spent}
      progress={{ label: '예산 사용률', percent: pace.percent }}
      meta={[
        `예산 ${formatMoney(budget)}원의 ${pace.percent}%`,
        `${pace.daysLeft}일 남음`,
      ]}
      footer={getBudgetMessage(summary)}
      action={{ label: '예산 바꾸기', onClick: onEdit }}
    />
  )
}

function getBudgetMessage({ pace, scheduled }: HomeSummary) {
  if (pace.remaining < 0) {
    return { label: '예산을 이만큼 넘었어요', amount: -pace.remaining }
  }
  if (scheduled > pace.remaining) {
    return {
      label: '예정된 결제까지 하면 모자라요',
      amount: scheduled - pace.remaining,
    }
  }
  return {
    label: '하루에 이만큼 쓰면 딱 맞아요',
    amount: pace.dailyAllowance,
  }
}

function formatPeriod({ start, end }: Period) {
  const short = (date: string) => date.slice(5).split('-').map(Number).join('/')
  return `${short(start)} ~ ${short(end)}`
}
