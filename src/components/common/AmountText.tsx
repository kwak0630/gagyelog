import type { TransactionKind } from '@/domain/model'
import { formatMoney, formatTransactionAmount } from '@/domain/money'
import { cn } from '@/lib/utils'

const KINDS: Record<TransactionKind, { label: string; className: string }> = {
  expense: { label: '지출', className: 'text-expense' },
  income: { label: '수입', className: 'text-income' },
  transfer: { label: '이체', className: 'text-transfer' },
  adjust: { label: '잔액 보정', className: 'text-ink-muted' },
}

interface AmountTextProps {
  kind: TransactionKind
  /** 원화 정수 */
  amount: number
  className?: string
}

export function AmountText({ kind, amount, className }: AmountTextProps) {
  const { label, className: color } = KINDS[kind]
  return (
    <span
      className={cn(
        'text-amount whitespace-nowrap tabular-nums',
        color,
        className,
      )}
    >
      <span className="sr-only">{label} </span>
      {formatTransactionAmount(kind, amount)}원
    </span>
  )
}

/** 한 화면에 하나만 쓰는 큰 금액 */
export function AmountHero({ amount }: { amount: number }) {
  return (
    <p className="font-num text-amount-hero tabular-nums">
      {formatMoney(amount)}
      <span className="ml-[0.25em] font-sans text-[0.55em] font-semibold">
        원
      </span>
    </p>
  )
}
