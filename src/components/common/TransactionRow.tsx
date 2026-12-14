import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { TransactionKind } from '@/domain/model'
import { cn } from '@/lib/utils'
import { AmountText } from './AmountText'

interface TransactionListProps {
  /** 날짜 구분 등 목록 제목 */
  label: string
  children: ReactNode
}

export function TransactionList({ label, children }: TransactionListProps) {
  return (
    <section aria-label={label}>
      <h3 className="px-4 pb-2 text-caption text-ink-muted">{label}</h3>
      <ul className="divide-y divide-line rounded-lg bg-surface px-4">
        {children}
      </ul>
    </section>
  )
}

interface ListCardProps {
  title: string
  /** 제목 오른쪽의 건수나 합계 */
  aside?: string
  children: ReactNode
}

/** 제목이 카드 안에 있는 목록. children은 TransactionRow */
export function ListCard({ title, aside, children }: ListCardProps) {
  return (
    <section aria-label={title} className="rounded-lg bg-surface px-4 py-1">
      <div className="flex items-baseline justify-between gap-4 pt-3 pb-1">
        <h2 className="text-body font-semibold">{title}</h2>
        {aside && (
          <span className="text-caption text-ink-muted tabular-nums">
            {aside}
          </span>
        )}
      </div>
      <ul className="divide-y divide-line">{children}</ul>
    </section>
  )
}

interface TransactionRowProps {
  /** 아이콘 또는 예정 거래의 날짜(예: 15일) */
  icon: LucideIcon | string
  title: string
  /** 분류·시간·결제수단, 외화면 "USD 13.49"까지. 큰글씨 모드에서는 숨긴다. */
  meta?: string[]
  kind: TransactionKind
  amount: number
  /** 원화 금액이 아직 확정되지 않은 외화 거래 */
  isEstimated?: boolean
  /** 아직 오지 않은 반복 거래 */
  isScheduled?: boolean
  onClick?: () => void
}

export function TransactionRow({
  icon: Icon,
  title,
  meta = [],
  kind,
  amount,
  isEstimated = false,
  isScheduled = false,
  onClick,
}: TransactionRowProps) {
  const content = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-muted">
        {typeof Icon === 'string' ? (
          <span className="text-[0.75em] font-semibold whitespace-nowrap text-ink-muted tabular-nums">
            {Icon}
          </span>
        ) : (
          <Icon aria-hidden className="size-5" strokeWidth={1.8} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{title}</span>
        <span className="flex items-center gap-1 text-caption text-ink-muted big-text:flex-wrap">
          {meta.length > 0 && (
            <span className="truncate big-text:hidden">{meta.join(' · ')}</span>
          )}
          {/* 날짜 칸이 있으면 이미 예정임을 알 수 있다. */}
          {isScheduled && typeof Icon !== 'string' && <Badge>예정</Badge>}
          {isEstimated && <Badge>예상</Badge>}
        </span>
      </span>
      <AmountText
        kind={kind}
        amount={amount}
        className={cn(
          isScheduled && 'border-b border-dashed border-line text-ink-muted',
        )}
      />
    </>
  )
  const rowClass = 'flex min-h-tap w-full items-center gap-3 py-3 text-left'

  return (
    <li>
      {onClick ? (
        <button type="button" className={rowClass} onClick={onClick}>
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  )
}

function Badge({ children }: { children: string }) {
  return (
    <span className="shrink-0 rounded-sm bg-surface-muted px-1.5">
      {children}
    </span>
  )
}
