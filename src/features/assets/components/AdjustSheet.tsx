import { useState } from 'react'
import { BottomSheet } from '@/components/common/BottomSheet'
import { Button } from '@/components/ui/button'
import { formatMoney, formatTransactionAmount } from '@/domain/money'
import { showToast, showUndoToast } from '@/lib/toast'
import { useToday } from '@/lib/useToday'
import { adjustBalance } from '../lib/accountRepository'
import { toBalance, toBalanceValue } from '../lib/balanceValue'
import { BalanceInput } from './BalanceInput'

interface AdjustSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accountId: string
  balance: number
  isDebt: boolean
}

/** 장부 잔액을 실제 잔액에 맞춘다. */
export function AdjustSheet({
  open,
  onOpenChange,
  ...props
}: AdjustSheetProps) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="잔액 맞추기">
      <AdjustForm {...props} onClose={() => onOpenChange(false)} />
    </BottomSheet>
  )
}

interface AdjustFormProps {
  accountId: string
  balance: number
  isDebt: boolean
  onClose: () => void
}

function AdjustForm({ accountId, balance, isDebt, onClose }: AdjustFormProps) {
  const today = useToday()
  const [value, setValue] = useState(() => toBalanceValue(balance, isDebt))
  const [error, setError] = useState('')
  const [isSaving, setSaving] = useState(false)
  const difference = toBalance(value, isDebt) - balance

  async function save() {
    if (isSaving) return
    setSaving(true)
    try {
      const undo = await adjustBalance(
        accountId,
        toBalance(value, isDebt),
        today,
      )
      if (undo) showUndoToast('잔액을 맞췄어요.', undo)
      else showToast('이미 잔액이 같아요.')
      onClose()
    } catch {
      setError('저장하지 못했어요. 잠시 뒤 다시 해 주세요.')
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-label text-ink-muted">
        은행이나 카드 앱에 보이는 금액을 적어 주세요. 차이만큼 ‘잔액 보정’으로
        남고, 수입·지출 통계에는 들어가지 않아요.
      </p>
      <BalanceInput isDebt={isDebt} value={value} onChange={setValue} />
      <p role="status" className="text-label tabular-nums">
        {difference === 0
          ? '장부와 같아요.'
          : `장부 잔액 ${formatMoney(balance)}원에서 ${formatTransactionAmount('adjust', difference)}원 바뀌어요.`}
      </p>
      <p role="alert" className="text-label text-expense empty:hidden">
        {error}
      </p>
      <Button
        className="w-full"
        disabled={isSaving}
        onClick={() => void save()}
      >
        맞추기
      </Button>
    </div>
  )
}
