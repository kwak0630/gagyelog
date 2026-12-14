import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { SegmentedControl } from '@/components/common/SegmentedControl'
import { Button } from '@/components/ui/button'
import {
  evaluateExpression,
  formatExpression,
  hasOperator,
  pressKey,
  type CalculatorKey,
} from '@/domain/calculator'
import type { Account, Category, Transaction } from '@/domain/model'
import { formatMoney } from '@/domain/money'
import { showUndoToast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import {
  changeKind,
  nextDraft,
  toTransactionInput,
  type EntryDraft,
  type EntryKind,
} from '../lib/entryDraft'
import { getSuggestions } from '../lib/suggest'
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from '../lib/transactionRepository'
import { Keypad } from './Keypad'

const KIND_OPTIONS: { value: EntryKind; label: string }[] = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
  { value: 'transfer', label: '이체' },
]

interface EntryFormProps {
  initialDraft: EntryDraft
  /** 수정할 거래. 없으면 새로 적는다. */
  transaction?: Transaction
  accounts: Account[]
  categories: Category[]
  /** 자동 완성에 쓸 최근 거래 */
  history: Transaction[]
  onClose: () => void
}

export function EntryForm({
  initialDraft,
  transaction,
  accounts,
  categories,
  history,
  onClose,
}: EntryFormProps) {
  const [draft, setDraft] = useState(initialDraft)
  const [error, setError] = useState('')
  const [isSaving, setSaving] = useState(false)

  const isTransfer = draft.kind === 'transfer'
  const result = evaluateExpression(draft.expression)
  const suggestions = getSuggestions(history, draft.kind, draft.content).filter(
    ({ content }) => content !== draft.content,
  )

  function update(patch: Partial<EntryDraft>) {
    setDraft((current) => ({ ...current, ...patch }))
    setError('')
  }

  function press(key: CalculatorKey) {
    setDraft((current) => ({
      ...current,
      expression: pressKey(current.expression, key),
    }))
    setError('')
  }

  /** 실제 키보드로도 금액을 넣을 수 있다. 글자를 적는 칸에서는 끼어들지 않는다. */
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
    if (/^[\d+*/-]$/.test(event.key)) press(event.key as CalculatorKey)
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
    const parsed = toTransactionInput(draft, transaction)
    if (!parsed.ok) {
      setError(parsed.message)
      return
    }
    void run(async () => {
      const undo = transaction
        ? await updateTransaction(transaction.id, parsed.input)
        : await createTransaction(parsed.input)
      showUndoToast(transaction ? '고쳤어요.' : '저장했어요.', undo)
      if (andContinue) setDraft(nextDraft)
      else onClose()
    })
  }

  function remove(id: string) {
    void run(async () => {
      showUndoToast('휴지통으로 옮겼어요.', await deleteTransaction(id))
      onClose()
    })
  }

  return (
    <div className="space-y-3" onKeyDown={handleKeyDown}>
      <SegmentedControl
        label="거래 종류"
        options={KIND_OPTIONS}
        value={draft.kind}
        onChange={(kind) => {
          setDraft((current) => changeKind(current, kind))
          setError('')
        }}
      />

      <div
        role="status"
        aria-label="금액" // 키패드까지 내려도 금액이 보이게 위에 붙여 둔다.
        className="sticky -top-2 z-10 min-h-16 bg-surface py-1"
      >
        <p className="font-num text-amount-hero break-words tabular-nums">
          {formatExpression(draft.expression) || '0'}
          <span className="font-sans text-[0.55em] font-semibold">원</span>
        </p>
        {hasOperator(draft.expression) && (
          <p className="text-label text-ink-muted tabular-nums">
            {result === undefined
              ? '계산할 수 없는 식이에요'
              : `= ${formatMoney(result)}원`}
          </p>
        )}
      </div>

      <div className="divide-y divide-line border-y border-line">
        <div className="flex flex-wrap">
          <Field label="날짜" className="min-w-52">
            <input
              type="date"
              className={inputClass}
              value={draft.date}
              onChange={(e) => update({ date: e.target.value })}
            />
          </Field>
          <input
            type="time"
            aria-label="시각"
            className="min-h-tap shrink-0 bg-transparent"
            value={draft.time}
            onChange={(e) => update({ time: e.target.value })}
          />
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
              className="flex gap-2 overflow-x-auto pb-2"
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
          <Field label="분류">
            <select
              className={inputClass}
              value={draft.categoryId}
              onChange={(e) => update({ categoryId: e.target.value })}
            >
              <option value="">분류 없음</option>
              {categories
                .filter(
                  ({ id, kind, deletedAt }) =>
                    kind === draft.kind &&
                    (!deletedAt || id === draft.categoryId),
                )
                .map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
            </select>
          </Field>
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
          onChange={(accountId) => update({ accountId })}
        />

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

        {draft.kind === 'expense' && (
          <label className="flex min-h-tap items-center gap-3 text-label">
            <input
              type="checkbox"
              className="size-5 accent-primary-text"
              checked={draft.isRefund}
              onChange={(e) => update({ isRefund: e.target.checked })}
            />
            환불받은 돈이에요
          </label>
        )}
      </div>

      <Keypad onPress={press} />

      <div className="sticky -bottom-4 space-y-2 bg-surface pb-4">
        <p role="alert" className="text-label text-expense empty:hidden">
          {error}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {transaction ? (
            <Button
              variant="danger"
              disabled={isSaving}
              onClick={() => remove(transaction.id)}
            >
              삭제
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

const inputClass = 'min-h-tap w-full min-w-0 flex-1 bg-transparent'

interface FieldProps {
  label: string
  className?: string
  children: ReactNode
}

function Field({ label, className, children }: FieldProps) {
  return (
    <label className={cn('flex min-w-0 flex-1 items-center gap-3', className)}>
      <span className="w-20 shrink-0 text-label text-ink-muted">{label}</span>
      {children}
    </label>
  )
}

interface AccountFieldProps {
  label: string
  accounts: Account[]
  value: string
  onChange: (id: string) => void
}

function AccountField({ label, accounts, value, onChange }: AccountFieldProps) {
  return (
    <Field label={label}>
      <select
        className={inputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="" disabled>
          골라 주세요
        </option>
        {accounts
          .filter(
            ({ id, isHidden, deletedAt }) =>
              (!isHidden && !deletedAt) || id === value,
          )
          .map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
      </select>
    </Field>
  )
}
