import { useLiveQuery } from 'dexie-react-hooks'
import { ClipboardPaste } from 'lucide-react'
import { useState } from 'react'
import { AmountText } from '@/components/common/AmountText'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import type { Account } from '@/domain/model'
import { showUndoToast } from '@/lib/toast'
import { useToday } from '@/lib/useToday'
import { buildPlan, type PlanItem } from '../lib/importPlan'
import { importPayments } from '../lib/messageRepository'
import { parseMessage, splitMessages } from '../lib/parseMessage'

interface Failure {
  text: string
  reason: string
}

interface Result {
  items: PlanItem[]
  failures: Failure[]
}

/** 복사해 둔 결제 문자를 읽어 확인한 뒤 한 번에 넣는다. */
export function MessageImport() {
  const today = useToday()
  const accounts = useLiveQuery(() =>
    db.accounts.filter((a) => !a.deletedAt && !a.isHidden).sortBy('order'),
  )
  const categories = useLiveQuery(() => db.categories.toArray())
  const [result, setResult] = useState<Result>()
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set())
  const [chosenAccounts, setChosenAccounts] = useState<Record<string, string>>(
    {},
  )
  const [isManual, setManual] = useState(false)
  const [manualText, setManualText] = useState('')
  const [message, setMessage] = useState('')

  async function read(text: string) {
    const parsed = splitMessages(text).map((part) => parseMessage(part, today))
    const history = await db.transactions.orderBy('date').reverse().toArray()
    const items = buildPlan(
      parsed.flatMap((r) => (r.ok ? [r.payment] : [])),
      accounts ?? [],
      history,
    )
    setResult({
      items,
      failures: parsed.flatMap((r) => (r.ok ? [] : [r])),
    })
    setUnchecked(new Set())
    setChosenAccounts({})
    setMessage(
      parsed.length === 0
        ? '복사해 둔 글이 없어요. 문자를 복사한 뒤 다시 눌러 주세요.'
        : '',
    )
  }

  async function paste() {
    try {
      await read(await navigator.clipboard.readText())
    } catch {
      setManual(true)
      setMessage(
        '붙여넣기를 허용하지 않았어요. 아래 칸을 길게 눌러 붙여 넣어 주세요.',
      )
    }
  }

  const newItems = result?.items.filter((item) => item.status === 'new') ?? []
  const selected = newItems
    .filter(({ payment }) => !unchecked.has(payment.key))
    .map((item) => ({
      ...item,
      accountId: item.accountId ?? chosenAccounts[item.payment.key],
    }))

  async function save() {
    if (selected.some(({ accountId }) => !accountId)) {
      setMessage('결제수단을 골라 주세요.')
      return
    }
    try {
      const undo = await importPayments(selected)
      showUndoToast(`${selected.length}건 넣었어요.`, undo)
      // 단축어가 쌓아 둔 문자를 비워 다음에 다시 들어오지 않게 한다.
      await navigator.clipboard?.writeText('').catch(() => undefined)
      setResult(undefined)
      setManualText('')
      setManual(false)
      setMessage('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '넣지 못했어요.')
    }
  }

  const categoryName = (id?: string) =>
    categories?.find((category) => category.id === id)?.name
  const accountName = (id?: string) => accounts?.find((a) => a.id === id)?.name
  const duplicates = result?.items.filter((i) => i.status === 'duplicate') ?? []
  const missing =
    result?.items.filter((i) => i.status === 'missingOriginal') ?? []

  return (
    <div className="space-y-4">
      <Button className="w-full" onClick={paste}>
        <ClipboardPaste aria-hidden />
        복사한 문자 붙여넣기
      </Button>

      {isManual && (
        <div className="space-y-2">
          <label className="block space-y-2">
            <span className="text-label text-ink-muted">문자 붙여넣는 칸</span>
            <textarea
              className="min-h-32 w-full rounded-button bg-surface p-3 text-body placeholder:text-ink-muted focus-visible:focus-ring-input"
              placeholder="결제 문자를 여기에 붙여 넣어 주세요."
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
            />
          </label>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => read(manualText)}
          >
            읽기
          </Button>
        </div>
      )}

      <p role="status" className="text-label text-ink-muted empty:hidden">
        {message}
      </p>

      {result && (
        <section aria-label="읽은 결제" className="space-y-3">
          {newItems.length === 0 ? (
            <p className="rounded-lg bg-surface p-4 text-ink-muted">
              새로 넣을 결제가 없어요.
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-lg bg-surface px-4">
              {newItems.map((item) => (
                <PaymentRow
                  key={item.payment.key}
                  item={item}
                  accounts={accounts ?? []}
                  checked={!unchecked.has(item.payment.key)}
                  onCheck={(checked) => {
                    const next = new Set(unchecked)
                    if (checked) next.delete(item.payment.key)
                    else next.add(item.payment.key)
                    setUnchecked(next)
                  }}
                  chosenAccount={chosenAccounts[item.payment.key] ?? ''}
                  onChooseAccount={(id) =>
                    setChosenAccounts({
                      ...chosenAccounts,
                      [item.payment.key]: id,
                    })
                  }
                  categoryName={categoryName(item.categoryId)}
                  accountName={accountName(item.accountId)}
                />
              ))}
            </ul>
          )}

          {missing.length > 0 && (
            <Notice title={`원래 결제를 못 찾은 취소 ${missing.length}건`}>
              장부에 없는 결제의 취소라 넣지 않았어요. 필요하면 직접 적어
              주세요.
              <RawList texts={missing.map(({ payment }) => payment.text)} />
            </Notice>
          )}
          {duplicates.length > 0 && (
            <Notice title={`이미 넣은 문자 ${duplicates.length}건`}>
              같은 문자를 두 번 넣지 않도록 건너뛰었어요.
            </Notice>
          )}
          {result.failures.length > 0 && (
            <Notice title={`읽지 못한 글 ${result.failures.length}건`}>
              <ul className="space-y-2">
                {result.failures.map(({ text, reason }, index) => (
                  <li key={index}>
                    <p>{reason}</p>
                    <p className="text-caption whitespace-pre-line text-ink-muted">
                      {text}
                    </p>
                  </li>
                ))}
              </ul>
            </Notice>
          )}

          {newItems.length > 0 && (
            <Button
              className="w-full"
              disabled={selected.length === 0}
              onClick={save}
            >
              {selected.length}건 넣기
            </Button>
          )}
        </section>
      )}
    </div>
  )
}

interface PaymentRowProps {
  item: PlanItem
  accounts: readonly Account[]
  checked: boolean
  onCheck: (checked: boolean) => void
  chosenAccount: string
  onChooseAccount: (id: string) => void
  categoryName?: string
  accountName?: string
}

function PaymentRow({
  item: { payment, accountId, refundOf },
  accounts,
  checked,
  onCheck,
  chosenAccount,
  onChooseAccount,
  categoryName,
  accountName,
}: PaymentRowProps) {
  const meta = [
    `${Number(payment.date.slice(5, 7))}/${Number(payment.date.slice(8))} ${payment.time}`,
    accountName ?? payment.issuer.name,
    categoryName ?? '분류 없음',
    payment.installmentMonths && `${payment.installmentMonths}개월`,
    refundOf && '취소(환불)',
  ].filter(Boolean)
  return (
    <li className="space-y-2 py-3">
      <label className="flex min-h-tap cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-primary-text"
          checked={checked}
          onChange={(e) => onCheck(e.target.checked)}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{payment.merchant}</span>
          <span className="block text-caption text-ink-muted">
            {meta.join(' · ')}
          </span>
        </span>
        <AmountText
          kind="expense"
          amount={payment.isCancel ? -payment.amount : payment.amount}
        />
      </label>
      {!accountId && checked && (
        <label className="flex items-center gap-3 pl-8">
          <span className="shrink-0 text-label text-ink-muted">결제수단</span>
          <select
            className="field-input"
            value={chosenAccount}
            onChange={(e) => onChooseAccount(e.target.value)}
          >
            <option value="" disabled>
              {payment.issuer.name} 결제수단을 골라 주세요
            </option>
            {accounts.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
    </li>
  )
}

function Notice({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <details className="rounded-lg bg-surface p-4">
      <summary className="cursor-pointer text-label">{title}</summary>
      <div className="mt-2 space-y-2 text-label text-ink-muted">{children}</div>
    </details>
  )
}

function RawList({ texts }: { texts: string[] }) {
  return (
    <ul className="space-y-2">
      {texts.map((text, index) => (
        <li key={index} className="text-caption whitespace-pre-line">
          {text}
        </li>
      ))}
    </ul>
  )
}
