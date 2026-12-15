import { MessageSquareText } from 'lucide-react'
import { Link } from 'react-router'
import { useState } from 'react'
import { SummaryCard } from '@/components/common/SummaryCard'
import { ListCard } from '@/components/common/TransactionRow'
import { formatMoney, formatTransactionAmount } from '@/domain/money'
import { formatPeriod } from '@/domain/period'
import { BackupReminder } from '@/features/backup'
import { BudgetSheet } from '@/features/budget'
import { InstallGuide } from '@/features/pwa'
import { ProfileAvatar } from '@/features/settings'
import { ChallengeHomeCard } from '@/features/challenge'
import { EntryRowItem, QuickFavorites } from '@/features/transaction'
import type { HomeSummary } from './homeSummary'
import { useHome } from './useHome'

const MAX_UPCOMING = 3

export function HomePage() {
  const home = useHome()
  const [isBudgetSheetOpen, setBudgetSheetOpen] = useState(false)
  // IndexedDB는 금방 읽히므로 로딩 표시가 번쩍이지 않게 비워 둔다.
  if (!home) return <title>홈 · 가계log</title>

  const { period, monthStartDay, summary } = home
  const { upcoming, today } = summary

  return (
    <div className="space-y-4">
      <title>홈 · 가계log</title>
      <header className="flex min-h-tap items-center gap-3 pt-2">
        <ProfileAvatar />
        <div>
          <h1 className="text-title-lg">{Number(period.month.slice(5))}월</h1>
          <p className="text-caption text-ink-muted">
            {monthStartDay === 1 ? '개인 가계부' : formatPeriod(period)}
          </p>
        </div>
        <Link
          to="/more/messages"
          aria-label="결제 문자 가져오기"
          className="ml-auto grid size-tap place-items-center rounded-md text-ink-muted"
        >
          <MessageSquareText
            aria-hidden
            className="size-5.5"
            strokeWidth={1.8}
          />
        </Link>
      </header>

      <InstallGuide />
      <BudgetSummary
        summary={summary}
        onEdit={() => setBudgetSheetOpen(true)}
      />
      <ChallengeHomeCard />
      <QuickFavorites />
      <BackupReminder />

      {upcoming.length > 0 && (
        <ListCard title="다가오는 결제" aside={`${upcoming.length}건`}>
          {upcoming.slice(0, MAX_UPCOMING).map((row) => (
            <EntryRowItem key={row.id} row={row} showsDate />
          ))}
        </ListCard>
      )}

      {today.rows.length > 0 ? (
        <ListCard
          title="오늘"
          aside={`${formatTransactionAmount('expense', today.spent)}원`}
        >
          {today.rows.map((row) => (
            <EntryRowItem key={row.id} row={row} />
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
