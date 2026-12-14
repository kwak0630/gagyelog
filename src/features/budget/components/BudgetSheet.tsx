import { subDays } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { useId, useState } from 'react'
import { BottomSheet } from '@/components/common/BottomSheet'
import { MoneyInput } from '@/components/common/MoneyInput'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { findMonthlyBudget, sumExpense } from '@/domain/budget'
import { toDate, toDateString } from '@/domain/date'
import type { MonthString } from '@/domain/model'
import { formatMoney } from '@/domain/money'
import { getPeriodContaining, type Period } from '@/domain/period'
import { showUndoToast } from '@/lib/toast'
import { useToday } from '@/lib/useToday'
import { saveBudgets } from '../lib/budgetRepository'

interface BudgetSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  period: Period
  monthStartDay: number
}

export function BudgetSheet({
  open,
  onOpenChange,
  period,
  monthStartDay,
}: BudgetSheetProps) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`${Number(period.month.slice(5))}월 예산`}
    >
      <BudgetLoader
        period={period}
        monthStartDay={monthStartDay}
        onClose={() => onOpenChange(false)}
      />
    </BottomSheet>
  )
}

interface BudgetLoaderProps {
  period: Period
  monthStartDay: number
  onClose: () => void
}

function BudgetLoader({ period, monthStartDay, onClose }: BudgetLoaderProps) {
  const today = useToday()
  const rows = useLiveQuery(
    () => loadRows(period, monthStartDay, today),
    [period, monthStartDay, today],
  )
  if (!rows) return null
  return <BudgetForm rows={rows} month={period.month} onClose={onClose} />
}

interface BudgetRow {
  /** 전체 예산이면 undefined */
  categoryId?: string
  name: string
  amount: number
  lastMonth: number
  thisMonth: number
}

async function loadRows(
  period: Period,
  monthStartDay: number,
  today: string,
): Promise<BudgetRow[]> {
  const last = getPeriodContaining(
    toDateString(subDays(toDate(period.start), 1)),
    monthStartDay,
  )
  const [categories, budgets, transactions] = await Promise.all([
    db.categories.where('kind').equals('expense').toArray(),
    db.budgets.toArray(),
    db.transactions
      .where('date')
      .between(last.start, today, true, true)
      .toArray(),
  ])
  const lastTransactions = transactions.filter(({ date }) => date <= last.end)
  const thisTransactions = transactions.filter(
    ({ date }) => date >= period.start,
  )

  const row = (name: string, categoryId?: string): BudgetRow => {
    const sum = (list: typeof transactions) =>
      sumExpense(
        categoryId ? list.filter((t) => t.categoryId === categoryId) : list,
      )
    return {
      categoryId,
      name,
      amount: findMonthlyBudget(budgets, period.month, categoryId)?.amount ?? 0,
      lastMonth: sum(lastTransactions),
      thisMonth: sum(thisTransactions),
    }
  }

  return [
    row('전체'),
    ...categories
      .filter(({ deletedAt }) => !deletedAt)
      .sort((a, b) => a.order - b.order)
      .map(({ id, name }) => row(name, id)),
  ]
}

interface BudgetFormProps {
  rows: BudgetRow[]
  month: MonthString
  onClose: () => void
}

function BudgetForm({ rows, month, onClose }: BudgetFormProps) {
  // rows와 같은 순서. 시트를 열어 둔 동안 DB가 바뀌어도 적던 값을 지킨다.
  const [amounts, setAmounts] = useState(() => rows.map((row) => row.amount))
  const [error, setError] = useState('')
  const [isSaving, setSaving] = useState(false)

  const [total, ...categoryAmounts] = amounts
  const categorySum = categoryAmounts.reduce((sum, amount) => sum + amount, 0)
  const excess = categorySum - total

  async function save() {
    if (isSaving) return
    setSaving(true)
    try {
      const undo = await saveBudgets(
        month,
        rows.map(({ categoryId }, index) => ({
          categoryId,
          amount: amounts[index],
        })),
      )
      showUndoToast('예산을 저장했어요.', undo)
      onClose()
    } catch {
      setError('저장하지 못했어요. 잠시 뒤 다시 해 주세요.')
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-label text-ink-muted">
        이번 달부터 바꾸기 전까지 매달 적용돼요. 비워 두면 예산을 두지 않아요.
      </p>
      <ul className="divide-y divide-line">
        {rows.map((row, index) => (
          <BudgetField
            key={row.categoryId ?? 'total'}
            row={row}
            amount={amounts[index]}
            onChange={(amount) =>
              setAmounts((current) => current.with(index, amount))
            }
          />
        ))}
      </ul>
      <div className="sticky -bottom-4 space-y-2 border-t border-line bg-surface pt-2 pb-4">
        <p role="status" className="text-label text-ink-muted tabular-nums">
          분류 합계 {formatMoney(categorySum)}원
          {total > 0 && excess > 0 && (
            <span className="text-warning">
              {' '}
              · 전체 예산보다 {formatMoney(excess)}원 많아요
            </span>
          )}
        </p>
        <p role="alert" className="text-label text-expense empty:hidden">
          {error}
        </p>
        <Button
          className="w-full"
          disabled={isSaving}
          onClick={() => void save()}
        >
          저장
        </Button>
      </div>
    </div>
  )
}

interface BudgetFieldProps {
  row: BudgetRow
  amount: number
  onChange: (amount: number) => void
}

function BudgetField({ row, amount, onChange }: BudgetFieldProps) {
  const id = useId()
  const { name, lastMonth, thisMonth } = row
  return (
    <li className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block truncate">
          {name}
        </label>
        <p className="text-caption text-ink-muted tabular-nums">
          이번 달 {formatMoney(thisMonth)}원
          {amount > 0 && ` (${Math.floor((thisMonth * 100) / amount)}%)`}
          <br />
          지난달 {formatMoney(lastMonth)}원
        </p>
      </div>
      <MoneyInput
        id={id}
        value={amount}
        onChange={onChange}
        className="w-40 shrink-0 big-text:w-36"
      />
    </li>
  )
}
