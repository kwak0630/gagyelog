export interface BalanceValue {
  amount: number
  /** 자산이면 마이너스, 카드·대출이면 오히려 남은 돈 */
  isOpposite: boolean
}

export const toBalanceValue = (
  balance: number,
  isDebt: boolean,
): BalanceValue => ({
  amount: Math.abs(balance),
  isOpposite: isDebt ? balance > 0 : balance < 0,
})

export const toBalance = (
  { amount, isOpposite }: BalanceValue,
  isDebt: boolean,
): number => (amount === 0 ? 0 : isDebt === isOpposite ? amount : -amount)
