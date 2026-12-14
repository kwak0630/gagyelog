import { calculateBalances, summarizeAssets } from '@/domain/balance'
import {
  calculateCardDue,
  getCardBilling,
  type CardBilling,
  type CardDue,
} from '@/domain/card'
import type {
  Account,
  AccountGroup,
  DateString,
  Transaction,
} from '@/domain/model'

export interface AssetData {
  groups: AccountGroup[]
  accounts: Account[]
  transactions: Transaction[]
}

export interface AccountSummary {
  account: Account
  balance: number
  /** 마감일과 결제일을 정한 카드 */
  payment?: CardBilling & CardDue
}

export function buildAssets(
  { groups, accounts, transactions }: AssetData,
  today: DateString,
) {
  const active = accounts
    .filter(({ deletedAt }) => !deletedAt)
    .sort((a, b) => a.order - b.order)
  const balances = calculateBalances(active, transactions, today)
  const cardGroupIds = new Set(
    groups.filter(({ type }) => type === 'card').map(({ id }) => id),
  )

  const summaries = active.map((account): AccountSummary => {
    const billing = cardGroupIds.has(account.groupId)
      ? getCardBilling(account, today)
      : undefined
    return {
      account,
      balance: balances.get(account.id) ?? 0,
      payment: billing && {
        ...billing,
        ...calculateCardDue(account, transactions, billing, today),
      },
    }
  })
  const visible = summaries.filter(({ account }) => !account.isHidden)

  return {
    total: summarizeAssets(active, balances),
    groups: [...groups]
      .sort((a, b) => a.order - b.order)
      .map((group) => {
        const items = visible.filter((s) => s.account.groupId === group.id)
        return {
          group,
          items,
          total: items
            .filter(({ account }) => account.includeInTotal)
            .reduce((sum, { balance }) => sum + balance, 0),
        }
      })
      .filter(({ items }) => items.length > 0),
    hidden: summaries.filter(({ account }) => account.isHidden),
  }
}
