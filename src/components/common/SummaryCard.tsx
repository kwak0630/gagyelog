import { formatMoney } from '@/domain/money'
import { AmountHero } from './AmountText'

interface SummaryCardProps {
  label: string
  amount: number
  /** 예산을 정하지 않았으면 생략한다. */
  progress?: {
    label: string
    /** 100을 넘을 수 있다. 막대는 100에서 멈추고 글자로 실제 값을 알린다. */
    percent: number
  }
  /** 예: 예산의 62%, 12일 남았어요 */
  meta?: string[]
  /** 예: 하루 권장 지출 */
  footer?: { label: string; amount: number }
}

export function SummaryCard({
  label,
  amount,
  progress,
  meta = [],
  footer,
}: SummaryCardProps) {
  const filled = Math.min(100, Math.max(0, progress?.percent ?? 0))
  return (
    <section
      aria-label={label}
      className="rounded-xl bg-primary p-5 text-primary-ink"
    >
      <h2 className="text-label">{label}</h2>
      <AmountHero amount={amount} />
      {progress && (
        <div
          role="progressbar"
          aria-label={progress.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={filled}
          aria-valuetext={`${progress.percent}%`}
          className="mt-4 h-2 overflow-hidden rounded-full bg-primary-ink/25"
        >
          <div
            className="h-full rounded-full bg-primary-ink"
            style={{ width: `${filled}%` }}
          />
        </div>
      )}
      {meta.length > 0 && (
        <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-label">
          {meta.map((text) => (
            <span key={text}>{text}</span>
          ))}
        </div>
      )}
      {footer && (
        <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-primary-ink/25 pt-3 text-label">
          <span>{footer.label}</span>
          <span className="text-body font-semibold tabular-nums">
            {formatMoney(footer.amount)}원
          </span>
        </p>
      )}
    </section>
  )
}
