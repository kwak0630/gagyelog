import type { Account, DateString, Transaction } from './model'

/** asOf 날짜까지의 계좌별 잔액. 잔액은 저장하지 않고 항상 이 함수로 구한다. */
export function calculateBalances(
  accounts: readonly Account[],
  transactions: readonly Transaction[],
  asOf: DateString,
): Map<string, number> {
  const balances = new Map(accounts.map((a) => [a.id, a.initialBalance]))
  const initialDates = new Map(accounts.map((a) => [a.id, a.initialDate]))

  for (const transaction of transactions) {
    const { kind, date, amount, accountId, toAccountId, fee = 0 } = transaction
    if (transaction.deletedAt || date > asOf) continue

    const add = (id: string, change: number) => {
      const balance = balances.get(id)
      const initialDate = initialDates.get(id)
      if (balance === undefined || initialDate === undefined) return
      if (date >= initialDate) balances.set(id, balance + change)
    }

    switch (kind) {
      case 'income':
      case 'adjust':
        add(accountId, amount)
        break
      case 'expense':
        add(accountId, -amount)
        break
      case 'transfer':
        add(accountId, -(amount + fee))
        if (toAccountId) add(toAccountId, amount)
        break
    }
  }
  return balances
}

export interface AssetSummary {
  assets: number
  /** 갚을 돈. 양수로 나타낸다. */
  liabilities: number
  netWorth: number
}

/** 숨긴 계좌도 '합계 포함'이 켜져 있으면 더한다. */
export function summarizeAssets(
  accounts: readonly Account[],
  balances: ReadonlyMap<string, number>,
): AssetSummary {
  let assets = 0
  let liabilities = 0
  for (const { id, includeInTotal, deletedAt } of accounts) {
    if (!includeInTotal || deletedAt) continue
    const balance = balances.get(id) ?? 0
    if (balance >= 0) assets += balance
    else liabilities -= balance
  }
  return { assets, liabilities, netWorth: assets - liabilities }
}
