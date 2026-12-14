import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatDay } from '@/domain/date'
import type { Transaction } from '@/domain/model'
import { formatTransactionAmount } from '@/domain/money'
import { showUndoToast } from '@/lib/toast'
import { useToday } from '@/lib/useToday'
import { removeEntry } from '../lib/saveEntry'

interface AdjustmentDetailProps {
  transaction: Transaction
  accountName?: string
  onClose: () => void
}

/** 잔액 보정은 고치지 않고 지운 뒤 다시 맞추게 한다. */
export function AdjustmentDetail({
  transaction,
  accountName,
  onClose,
}: AdjustmentDetailProps) {
  const today = useToday()
  const [error, setError] = useState('')

  async function remove() {
    try {
      const undo = await removeEntry({ type: 'transaction', transaction })
      showUndoToast('잔액 보정을 지웠어요.', undo)
      onClose()
    } catch {
      setError('지우지 못했어요. 잠시 뒤 다시 해 주세요.')
    }
  }

  return (
    <div className="space-y-4">
      <p>
        {formatDay(transaction.date, today)}에 {accountName} 잔액을{' '}
        <strong className="whitespace-nowrap tabular-nums">
          {formatTransactionAmount('adjust', transaction.amount)}원
        </strong>{' '}
        맞췄어요.
      </p>
      <p className="text-label text-ink-muted">
        금액을 바꾸려면 지운 뒤 계좌 화면에서 다시 맞춰 주세요.
      </p>
      <p role="alert" className="text-label text-expense empty:hidden">
        {error}
      </p>
      <Button variant="danger" className="w-full" onClick={() => void remove()}>
        잔액 보정 삭제
      </Button>
    </div>
  )
}
