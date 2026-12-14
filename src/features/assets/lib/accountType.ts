import type { AccountGroupType } from '@/domain/model'

/** 계좌 아이콘은 종류를 따른다. */
export const ACCOUNT_ICONS: Record<AccountGroupType, string> = {
  cash: 'banknote',
  bank: 'landmark',
  card: 'credit-card',
  saving: 'piggy-bank',
  invest: 'chart-line',
  loan: 'hand-coins',
  etc: 'wallet',
}

/** 잔액을 '갚을 돈'으로 묻는 종류. 저장할 때는 음수로 바꾼다. */
export const isDebtType = (type: AccountGroupType | undefined): boolean =>
  type === 'card' || type === 'loan'
