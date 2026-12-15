import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import type { Undo } from '@/db/undo'
import type { Transaction } from '@/domain/model'
import type { PlanItem } from './importPlan'

/** 고른 결제들을 한 번에 넣는다. 되돌리면 한 번에 지운다. */
export async function importPayments(
  items: readonly PlanItem[],
): Promise<Undo> {
  const transactions: Transaction[] = items.map(
    ({ payment, accountId, categoryId, refundOf }) => {
      if (!accountId) throw new Error('결제수단을 골라 주세요.')
      return {
        ...createEntity(),
        kind: 'expense',
        date: payment.date,
        time: payment.time,
        // 취소는 음수 지출(환불)이다.
        amount: payment.isCancel ? -payment.amount : payment.amount,
        accountId,
        categoryId,
        content: payment.merchant,
        memo: '',
        tagIds: [],
        photoIds: [],
        refundOf,
        installment: payment.installmentMonths
          ? { months: payment.installmentMonths, interestFree: false }
          : undefined,
        source: 'sms',
        sourceRefId: payment.key,
      }
    },
  )
  await db.transaction('rw', db.transactions, async () => {
    // 그사이 다른 화면에서 넣었을 수 있어 한 번 더 확인한다.
    const keys = transactions.map(({ sourceRefId }) => sourceRefId ?? '')
    const existing = await db.transactions
      .filter((t) => !t.deletedAt && keys.includes(t.sourceRefId ?? ''))
      .count()
    if (existing > 0)
      throw new Error('이미 넣은 문자가 섞여 있어요. 다시 붙여 넣어 주세요.')
    await db.transactions.bulkAdd(transactions)
  })
  const ids = transactions.map(({ id }) => id)
  return () => db.transactions.bulkDelete(ids)
}
