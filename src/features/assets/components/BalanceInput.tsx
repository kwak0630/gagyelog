import { useId } from 'react'
import { CheckField } from '@/components/common/FormField'
import { MoneyInput } from '@/components/common/MoneyInput'
import type { BalanceValue } from '../lib/balanceValue'

interface BalanceInputProps {
  isDebt: boolean
  value: BalanceValue
  onChange: (value: BalanceValue) => void
}

// 휴대폰 숫자 키패드에는 빼기 기호가 없어 부호를 따로 고르게 한다.
export function BalanceInput({ isDebt, value, onChange }: BalanceInputProps) {
  const id = useId()
  return (
    <div className="py-2">
      <label htmlFor={id} className="mb-1 block text-label text-ink-muted">
        {isDebt ? '지금 갚을 돈' : '지금 잔액'}
      </label>
      <MoneyInput
        id={id}
        value={value.amount}
        onChange={(amount) => onChange({ ...value, amount })}
      />
      <CheckField
        label={
          isDebt
            ? '갚을 돈이 아니라 더 내서 남은 돈이에요'
            : '마이너스 잔액이에요'
        }
        checked={value.isOpposite}
        onChange={(isOpposite) => onChange({ ...value, isOpposite })}
      />
    </div>
  )
}
