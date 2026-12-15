import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { formatExpression, hasOperator } from '@/domain/calculator'
import { CURRENCIES } from '@/domain/currencies'
import { deriveRate } from '@/domain/fx'
import type { CurrencyCode } from '@/domain/model'
import { formatForeignMoney, formatMoney } from '@/domain/money'
import type { DraftAmount, EntryDraft } from '../lib/entryDraft'

interface AmountPanelProps {
  draft: EntryDraft
  amount: DraftAmount
  isRateLoading: boolean
  isCard: boolean
  /** 최근에 쓴 통화부터 */
  recentCurrencies: CurrencyCode[]
  onCurrencyChange: (currency: CurrencyCode) => void
  onRateChange: (rate: EntryDraft['fixedRate']) => void
  isKeypadOpen: boolean
  /** 금액을 누르면 키패드를 연다. */
  onAmountPress: () => void
}

export function AmountPanel({
  draft,
  amount,
  isRateLoading,
  isCard,
  recentCurrencies,
  onCurrencyChange,
  onRateChange,
  isKeypadOpen,
  onAmountPress,
}: AmountPanelProps) {
  const [isEditingRate, setEditingRate] = useState(false)
  const { currency, expression, fixedRate } = draft
  const { original, krw, rate } = amount
  const isForeign = currency !== 'KRW'
  const order = ({ code }: { code: CurrencyCode }) => {
    const index = recentCurrencies.indexOf(code)
    return index === -1 ? recentCurrencies.length : index
  }
  const [won, ...others] = CURRENCIES
  const currencies = [won, ...others.sort((a, b) => order(a) - order(b))]

  const setManualRate = (value: string) =>
    onRateChange({ rate: value, rateDate: draft.date, rateSource: 'manual' })

  return (
    <>
      {/* 키패드까지 내려도 금액이 보이게 위에 붙여 둔다. */}
      <div
        data-amount
        className="sticky -top-2 z-10 flex min-h-16 items-start gap-2 bg-surface py-1"
      >
        {draft.kind !== 'transfer' && (
          // 목록에는 통화 이름까지, 닫혔을 때는 코드만 보이게 투명한 select를 덮는다.
          <div className="relative flex min-h-tap shrink-0 items-center gap-1 rounded-full bg-surface-muted px-3 text-label font-semibold has-focus-visible:focus-ring">
            <span aria-hidden>{currency}</span>
            <ChevronDown aria-hidden className="size-4" />
            <select
              aria-label="통화"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value)}
              className="absolute inset-0 w-full cursor-pointer opacity-0"
            >
              {currencies.map(({ code, name }) => (
                <option key={code} value={code}>
                  {code} {name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="relative min-w-0 flex-1">
          {/* 금액 글자 위에 투명한 버튼을 덮어, 눌러서 키패드를 연다. */}
          <button
            type="button"
            aria-label="금액 키패드 열기"
            aria-expanded={isKeypadOpen}
            className="absolute inset-0 z-10 rounded-button focus-visible:focus-ring"
            onClick={onAmountPress}
          />
          <div role="status" aria-label="금액" className="min-w-0">
            <p className="font-num text-amount-hero break-words tabular-nums">
              {formatExpression(expression) || '0'}
              {/* 띄어쓰기는 글자 대신 여백으로 둔다(읽을 때는 "1,000원" 그대로). */}
              <span className="ml-2.5 font-sans text-[0.55em] font-semibold">
                {isForeign ? currency : '원'}
              </span>
            </p>
            {hasOperator(expression) && (
              <p className="text-label text-ink-muted tabular-nums">
                {original === undefined
                  ? '계산할 수 없는 식이에요'
                  : `= ${isForeign ? formatForeignMoney(original, currency) : `${formatMoney(original)}원`}`}
              </p>
            )}
            {isForeign && krw !== undefined && (
              <p className="text-label font-semibold tabular-nums">
                ≈ {formatMoney(krw)}원
              </p>
            )}
          </div>
        </div>
      </div>

      {isForeign && (
        <section
          aria-label="환율"
          className="space-y-1 rounded-md bg-surface-muted p-3 text-label"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <p className="tabular-nums">
              {rate
                ? `1 ${currency} = ${formatExpression(rate.rate)}원 · ${
                    rate.rateSource === 'manual'
                      ? '직접 입력'
                      : `${formatShortDate(rate.rateDate)} 기준`
                  }`
                : isRateLoading
                  ? '환율을 가져오고 있어요'
                  : '환율을 가져오지 못했어요. 직접 입력해 주세요.'}
            </p>
            <div className="flex gap-3">
              {fixedRate && (
                <button
                  type="button"
                  className={linkClass}
                  onClick={() => {
                    onRateChange(undefined)
                    setEditingRate(false)
                  }}
                >
                  거래일 환율로
                </button>
              )}
              <button
                type="button"
                aria-expanded={isEditingRate}
                className={linkClass}
                onClick={() => setEditingRate(!isEditingRate)}
              >
                환율 수정
              </button>
            </div>
          </div>
          {rate?.needsCheck && (
            <p className="text-warning">
              거래일 환율을 확인하지 못했어요. 나중에 ‘거래일 환율로’를 눌러
              주세요.
            </p>
          )}
          {isCard && (
            <p className="text-ink-muted">예상 원화 · 카드 청구 시 확정돼요</p>
          )}
          {isEditingRate && (
            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="text-ink-muted">환율</span>
                <input
                  type="text"
                  inputMode="decimal"
                  className={inputClass}
                  value={(fixedRate ?? rate)?.rate ?? ''}
                  onChange={(e) => {
                    const value = e.target.value.replaceAll(',', '')
                    if (/^\d{0,7}(\.\d{0,6})?$/.test(value))
                      setManualRate(value)
                  }}
                />
              </label>
              <label>
                <span className="text-ink-muted">원화 금액</span>
                <input
                  type="text"
                  inputMode="numeric"
                  className={inputClass}
                  disabled={!original || original < 0}
                  value={krw ?? ''}
                  onChange={(e) => {
                    const value = Number(
                      e.target.value.replace(/\D/g, '').slice(0, 12),
                    )
                    if (!original) return
                    setManualRate(
                      value > 0 ? deriveRate(value, original, currency) : '',
                    )
                  }}
                />
              </label>
            </div>
          )}
        </section>
      )}
    </>
  )
}

const linkClass = 'min-h-tap text-primary-text underline'
const inputClass =
  'min-h-tap w-full rounded-sm bg-surface px-3 text-body tabular-nums disabled:opacity-40'

const formatShortDate = (date: string) =>
  date.slice(5).split('-').map(Number).join('/')
