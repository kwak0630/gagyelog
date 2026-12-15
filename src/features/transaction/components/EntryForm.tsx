import { ChevronDown } from 'lucide-react'
import {
  createElement,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import { ChoiceGroup } from '@/components/common/ChoiceGroup'
import { CheckField, Field } from '@/components/common/FormField'
import { SegmentedControl } from '@/components/common/SegmentedControl'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { pressKey, type CalculatorKey } from '@/domain/calculator'
import { getMinorDigits } from '@/domain/fx'
import type { Account, Category, Transaction } from '@/domain/model'
import { useFxRate } from '@/features/fx'
import { REPEAT_OPTIONS } from '@/features/recurring'
import { getIcon } from '@/lib/icons'
import { showUndoToast } from '@/lib/toast'
import { useToday } from '@/lib/useToday'
import {
  changeCurrency,
  changeKind,
  getDraftAmount,
  nextDraft,
  parseTagNames,
  toTransactionInput,
  INSTALLMENT_MONTHS,
  type EntryDraft,
  type EntryKind,
} from '../lib/entryDraft'
import { keepDraft } from '../lib/draftMemory'
import { removeEntry, saveEntry, type EntryTarget } from '../lib/saveEntry'
import { getSuggestions } from '../lib/suggest'
import { AmountPanel } from './AmountPanel'
import { Keypad } from './Keypad'

const KIND_OPTIONS: { value: EntryKind; label: string }[] = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
  { value: 'transfer', label: '이체' },
]

interface EntryFormProps {
  initialDraft: EntryDraft
  /** 닫았던 초안을 이어 적을 때, 새로 쓰기를 누르면 쓸 빈 초안 */
  freshDraft?: EntryDraft
  target: EntryTarget
  accounts: Account[]
  /** 카드로 분류된 계좌의 id */
  cardIds: ReadonlySet<string>
  categories: Category[]
  /** 자동 완성에 쓸 최근 거래 */
  history: Transaction[]
  onClose: () => void
}

export function EntryForm({
  initialDraft,
  freshDraft,
  target,
  accounts,
  cardIds,
  categories,
  history,
  onClose,
}: EntryFormProps) {
  const [draft, setDraft] = useState(initialDraft)
  const [error, setError] = useState('')
  const [isSaving, setSaving] = useState(false)
  const [isResumed, setResumed] = useState(Boolean(freshDraft))
  // 키패드는 저장 버튼 위에 붙여 스크롤 없이 누른다. 새 내역은 열어 두고, 고칠 때는 닫아 둔다.
  const [isKeypadOpen, setKeypadOpen] = useState(target.type === 'new')

  // 새 내역을 저장하지 않고 닫으면 남겨 둔다. 저장하면 비운다.
  const latest = useRef(draft)
  const isSaved = useRef(false)
  useEffect(() => {
    latest.current = draft
  }, [draft])
  useEffect(() => {
    if (target.type !== 'new') return
    return () => keepDraft(isSaved.current ? undefined : latest.current)
  }, [target.type])

  const isTransfer = draft.kind === 'transfer'
  const isRule = target.type === 'rule'
  const isCard = cardIds.has(draft.accountId)
  // 이미 적은 값이 있으면 처음부터 펼쳐 둔다.
  const hasDetails =
    isRule ||
    initialDraft.isRefund ||
    Boolean(initialDraft.memo || initialDraft.tags)
  const today = useToday()
  const autoRate = useFxRate(draft.date, draft.currency)
  const amount = getDraftAmount(draft, autoRate.data)
  const suggestions = getSuggestions(history, draft.kind, draft.content).filter(
    ({ content }) => content !== draft.content,
  )

  function update(patch: Partial<EntryDraft>) {
    setDraft((current) => ({ ...current, ...patch }))
    setError('')
  }

  /** 계좌의 기본 통화를 따라간다. 금액을 적었거나 통화를 직접 골랐으면 그대로 둔다. */
  function changeAccount(accountId: string) {
    const getCurrency = (id: string) =>
      accounts.find((account) => account.id === id)?.defaultCurrency ?? 'KRW'
    const followsAccount =
      !isTransfer &&
      draft.expression === '' &&
      draft.currency === getCurrency(draft.accountId)
    update({
      ...(followsAccount
        ? changeCurrency(draft, getCurrency(accountId))
        : undefined),
      accountId,
    })
  }

  function press(key: CalculatorKey) {
    setDraft((current) => ({
      ...current,
      expression: pressKey(
        current.expression,
        key,
        getMinorDigits(current.currency),
      ),
    }))
    setError('')
  }

  /** 실제 키보드로도 금액을 넣을 수 있다. 글자를 적는 칸에서는 끼어들지 않는다. */
  /** 글자를 적는 칸을 누르면 키패드를 내려 휴대폰 자판에 자리를 내준다. */
  function handleFocus(event: FocusEvent) {
    const { target } = event
    if (!(target instanceof HTMLElement) || target.closest('[data-amount]'))
      return
    if (
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLInputElement &&
        !['radio', 'checkbox'].includes(target.type))
    )
      setKeypadOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { target } = event
    if (
      target instanceof HTMLSelectElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLInputElement &&
        !['radio', 'checkbox'].includes(target.type))
    ) {
      return
    }
    if (/^[\d+*/.-]$/.test(event.key)) press(event.key as CalculatorKey)
    else if (event.key === 'Backspace') press('backspace')
    else return
    event.preventDefault()
  }

  async function run(action: () => Promise<void>) {
    if (isSaving) return
    setSaving(true)
    try {
      await action()
    } catch {
      setError('저장하지 못했어요. 잠시 뒤 다시 해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  function save(andContinue: boolean) {
    const parsed = toTransactionInput(draft, {
      today,
      isCard,
      autoRate: autoRate.data,
      base: target.type === 'transaction' ? target.transaction : undefined,
    })
    if (!parsed.ok) {
      setError(
        amount.original && !amount.rate && autoRate.isLoading
          ? '환율을 가져오고 있어요. 잠시만 기다려 주세요.'
          : parsed.message,
      )
      return
    }
    const last = isRule ? target.rule.lastGeneratedDate : undefined
    if (last && draft.date <= last) {
      setError(`이미 적은 날짜예요. ${last} 뒤로 골라 주세요.`)
      return
    }
    void run(async () => {
      const undo = await saveEntry(target, parsed.input, {
        tagNames: parseTagNames(draft.tags),
        repeat: draft.repeat,
        isFavorite: draft.isFavorite,
        today,
      })
      showUndoToast(target.type === 'new' ? '저장했어요.' : '고쳤어요.', undo)
      setResumed(false)
      if (andContinue) {
        setDraft(nextDraft)
      } else {
        isSaved.current = true
        onClose()
      }
    })
  }

  function remove(existing: Exclude<EntryTarget, { type: 'new' }>) {
    void run(async () => {
      showUndoToast(
        isRule ? '반복을 그만뒀어요.' : '휴지통으로 옮겼어요.',
        await removeEntry(existing),
      )
      onClose()
    })
  }

  return (
    <div className="space-y-3" onKeyDown={handleKeyDown} onFocus={handleFocus}>
      {isResumed && freshDraft && (
        <p className="flex items-center justify-between gap-3 rounded-md bg-surface-muted py-1 pr-1 pl-3 text-label">
          닫기 전에 적던 내용이에요.
          <Button
            variant="ghost"
            onClick={() => {
              setDraft(freshDraft)
              setResumed(false)
            }}
          >
            새로 쓰기
          </Button>
        </p>
      )}
      <SegmentedControl
        label="거래 종류"
        options={KIND_OPTIONS}
        value={draft.kind}
        onChange={(kind) => {
          setDraft((current) => changeKind(current, kind))
          setError('')
        }}
      />

      <AmountPanel
        draft={draft}
        amount={amount}
        isRateLoading={autoRate.isLoading}
        isCard={isCard}
        recentCurrencies={[
          ...new Set(history.flatMap(({ fx }) => (fx ? [fx.currency] : []))),
        ]}
        onCurrencyChange={(currency) => {
          setDraft((current) => changeCurrency(current, currency))
          setError('')
        }}
        onRateChange={(fixedRate) => update({ fixedRate })}
        isKeypadOpen={isKeypadOpen}
        onAmountPress={() => {
          // 휴대폰 자판이 떠 있으면 내린다.
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur()
          setKeypadOpen(true)
        }}
      />

      <div className="space-y-2">
        {/* 날짜와 시각은 한 줄에 둔다. 큰글씨(xl)는 한 줄에 다 안 들어가 시각을 날짜 칸 아래로 내린다. */}
        <div className="flex gap-2 [html[data-size=xl]_&]:flex-wrap">
          <Field
            label={isRule ? '다음 날짜' : '날짜'}
            className="[html[data-size=xl]_&]:basis-full"
          >
            <input
              type="date"
              className={inputClass}
              value={draft.date}
              onChange={(e) => update({ date: e.target.value })}
            />
          </Field>
          {!isRule && (
            <input
              type="time"
              aria-label="시각"
              className="field-input w-auto max-w-[45%] flex-none [html[data-size=xl]_&]:ml-23 [html[data-size=xl]_&]:max-w-none [html[data-size=xl]_&]:flex-1"
              value={draft.time}
              onChange={(e) => update({ time: e.target.value })}
            />
          )}
        </div>

        <div>
          <Field label="내용">
            <input
              type="text"
              className={inputClass}
              autoComplete="off"
              enterKeyHint="done"
              placeholder="어디에 썼나요?"
              value={draft.content}
              onChange={(e) => update({ content: e.target.value })}
            />
          </Field>
          {suggestions.length > 0 && (
            <ul
              aria-label="전에 적은 내용"
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-2"
            >
              {suggestions.map((item) => (
                <li key={item.id} className="shrink-0">
                  <button
                    type="button"
                    className="min-h-tap rounded-full bg-surface-muted px-4 text-label"
                    onClick={() =>
                      update({
                        content: item.content,
                        categoryId: item.categoryId ?? '',
                        accountId: item.accountId,
                        toAccountId: item.toAccountId ?? '',
                        // 금액을 이미 적었으면 통화는 그대로 둔다.
                        ...(draft.expression === '' && {
                          currency: item.fx?.currency ?? 'KRW',
                          fixedRate: undefined,
                        }),
                      })
                    }
                  >
                    {item.content}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!isTransfer && (
          <ChoiceGroup
            legend="분류"
            scroll
            options={[
              // 기본값이라 맨 앞에 둔다. 끝에 두면 처음부터 줄 끝으로 밀려 분류가 가려진다.
              { value: '', label: '없음' },
              ...categories
                .filter(
                  ({ id, kind, deletedAt }) =>
                    kind === draft.kind &&
                    (!deletedAt || id === draft.categoryId),
                )
                .map(({ id, name, icon }) => ({
                  value: id,
                  label: name,
                  content: (
                    <>
                      {createElement(getIcon(icon), {
                        'aria-hidden': true,
                        className: 'size-4',
                        strokeWidth: 1.8,
                      })}
                      {name}
                    </>
                  ),
                })),
            ]}
            value={draft.categoryId}
            onChange={(categoryId) => update({ categoryId })}
          />
        )}

        <AccountField
          label={
            isTransfer
              ? '보내는 계좌'
              : draft.kind === 'income'
                ? '받는 계좌'
                : '결제수단'
          }
          accounts={accounts}
          value={draft.accountId}
          onChange={changeAccount}
        />

        {isCard &&
          draft.kind === 'expense' &&
          !draft.isRefund &&
          draft.repeat === 'none' && (
            <Field label="할부">
              <select
                className={inputClass}
                value={draft.installment}
                onChange={(e) =>
                  update({ installment: Number(e.target.value) })
                }
              >
                <option value={0}>일시불</option>
                {INSTALLMENT_MONTHS.map((months) => (
                  <option key={months} value={months}>
                    {months}개월
                  </option>
                ))}
              </select>
            </Field>
          )}

        {isTransfer && (
          <>
            <AccountField
              label="받는 계좌"
              accounts={accounts}
              value={draft.toAccountId}
              onChange={(toAccountId) => update({ toAccountId })}
            />
            <Field label="수수료">
              <input
                type="text"
                inputMode="numeric"
                className={inputClass}
                placeholder="0"
                value={draft.fee}
                onChange={(e) =>
                  update({ fee: e.target.value.replace(/\D/g, '').slice(0, 7) })
                }
              />
            </Field>
          </>
        )}
      </div>

      {/* 가끔 쓰는 칸은 접어서 키패드가 한 화면에 들어오게 한다. */}
      <details open={hasDetails}>
        <summary className="min-h-tap cursor-pointer content-center text-label text-ink-muted">
          더 적기 (메모, 태그{target.type !== 'transaction' && ', 반복'})
        </summary>
        <div className="space-y-2">
          <Field label="메모">
            <input
              type="text"
              className={inputClass}
              autoComplete="off"
              enterKeyHint="done"
              value={draft.memo}
              onChange={(e) => update({ memo: e.target.value })}
            />
          </Field>

          <Field label="태그">
            <input
              type="text"
              className={inputClass}
              autoComplete="off"
              enterKeyHint="done"
              placeholder="띄어쓰기로 나눠요"
              value={draft.tags}
              onChange={(e) => update({ tags: e.target.value })}
            />
          </Field>

          {target.type !== 'transaction' && (
            <Field label="반복">
              <select
                className={inputClass}
                value={draft.repeat}
                onChange={(e) =>
                  update({ repeat: e.target.value as EntryDraft['repeat'] })
                }
              >
                {!isRule && <option value="none">반복 안 함</option>}
                {REPEAT_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          )}

          {draft.kind === 'expense' && (
            <CheckField
              label="환불받은 돈이에요"
              checked={draft.isRefund}
              onChange={(isRefund) => update({ isRefund })}
            />
          )}
          {!isRule && (
            <CheckField
              label="빠른 입력에 추가할게요"
              checked={draft.isFavorite}
              onChange={(isFavorite) => update({ isFavorite })}
            />
          )}
        </div>
      </details>

      {/* 바탕을 시트 끝까지 넓혀 뒤에서 가로로 넘친 칩이 비치지 않게 한다. */}
      <div
        className={cn(
          'sticky -bottom-4 z-20 -mx-4 space-y-2 bg-surface px-4 pb-4',
          isKeypadOpen && 'border-t border-line',
        )}
      >
        {isKeypadOpen && (
          <div className="pt-1">
            <div className="flex justify-center">
              <button
                type="button"
                aria-label="키패드 닫기"
                className="grid h-7 w-16 place-items-center rounded-full text-ink-muted focus-visible:focus-ring"
                onClick={() => setKeypadOpen(false)}
              >
                <ChevronDown aria-hidden className="size-5" />
              </button>
            </div>
            <Keypad
              hasDecimal={getMinorDigits(draft.currency) > 0}
              onPress={press}
            />
          </div>
        )}
        <p role="alert" className="text-label text-expense empty:hidden">
          {error}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {target.type !== 'new' ? (
            <Button
              variant="danger"
              disabled={isSaving}
              onClick={() => remove(target)}
            >
              {isRule ? '그만두기' : '삭제'}
            </Button>
          ) : (
            <Button
              variant="secondary"
              disabled={isSaving}
              onClick={() => save(true)}
            >
              하나 더
            </Button>
          )}
          <Button
            className="col-span-2"
            disabled={isSaving}
            onClick={() => save(false)}
          >
            저장
          </Button>
        </div>
      </div>
    </div>
  )
}

const inputClass = 'field-input'

interface AccountFieldProps {
  label: string
  accounts: Account[]
  value: string
  onChange: (id: string) => void
}

function AccountField({ label, accounts, value, onChange }: AccountFieldProps) {
  const usable = accounts.filter(
    ({ id, isHidden, deletedAt }) => (!isHidden && !deletedAt) || id === value,
  )
  return (
    <ChoiceGroup
      legend={label}
      scroll
      options={usable.map(({ id, name }) => ({ value: id, label: name }))}
      value={value}
      onChange={onChange}
    />
  )
}
