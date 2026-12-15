import type { Account, Transaction } from '@/domain/model'
import type { ParsedPayment } from './parseMessage'

export type PlanStatus =
  /** 새로 넣을 결제·취소 */
  | 'new'
  /** 이미 장부에 넣은 문자 */
  | 'duplicate'
  /** 취소 문자인데 원래 결제가 장부에 없다 */
  | 'missingOriginal'

export interface PlanItem {
  payment: ParsedPayment
  status: PlanStatus
  /** 못 찾으면 사용자가 고른다. */
  accountId?: string
  /** 같은 가게를 전에 적은 분류 */
  categoryId?: string
  /** 취소면 원래 결제 */
  refundOf?: string
}

/** 카드 끝 네 자리가 맞는 결제수단, 없으면 이름에 카드사 이름이 들어간 것 */
export function findAccount(
  payment: ParsedPayment,
  accounts: readonly Account[],
): Account | undefined {
  const usable = accounts.filter(({ deletedAt }) => !deletedAt)
  const byTail =
    payment.cardTail &&
    usable.find(({ cardNumberTail }) => cardNumberTail === payment.cardTail)
  if (byTail) return byTail
  const byName = usable.filter(({ name }) =>
    payment.issuer.accountHints.some((hint) => name.includes(hint)),
  )
  // 같은 카드사 결제수단이 여럿이면 어느 것인지 모르니 고르게 둔다.
  return byName.length === 1 ? byName[0] : undefined
}

export function buildPlan(
  payments: readonly ParsedPayment[],
  accounts: readonly Account[],
  /** 최근 거래부터 */
  history: readonly Transaction[],
): PlanItem[] {
  const alive = history.filter(({ deletedAt }) => !deletedAt)
  const imported = new Set(alive.map(({ sourceRefId }) => sourceRefId))
  const seen = new Set<string>()

  return payments.map((payment) => {
    const isDuplicate = imported.has(payment.key) || seen.has(payment.key)
    seen.add(payment.key)
    const account = findAccount(payment, accounts)
    const categoryId = alive.find(
      ({ kind, content, categoryId }) =>
        kind === 'expense' && content === payment.merchant && categoryId,
    )?.categoryId

    if (isDuplicate)
      return { payment, status: 'duplicate', accountId: account?.id }
    if (!payment.isCancel) {
      return { payment, status: 'new', accountId: account?.id, categoryId }
    }

    const original = alive.find(
      (t) =>
        t.kind === 'expense' &&
        t.amount === payment.amount &&
        t.content === payment.merchant &&
        (!account || t.accountId === account.id),
    )
    return original
      ? {
          payment,
          status: 'new',
          accountId: original.accountId,
          categoryId: original.categoryId,
          refundOf: original.id,
        }
      : { payment, status: 'missingOriginal', accountId: account?.id }
  })
}
