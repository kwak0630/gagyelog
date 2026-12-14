import { db } from './db'

/** 카드로 쓴 외화는 청구될 때까지 원화 금액이 확정되지 않는다. */
export async function isCardAccount(accountId: string): Promise<boolean> {
  const account = await db.accounts.get(accountId)
  const group = account && (await db.accountGroups.get(account.groupId))
  return group?.type === 'card'
}
