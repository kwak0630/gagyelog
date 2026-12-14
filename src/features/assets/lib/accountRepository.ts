import { format } from 'date-fns'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import {
  addWithUndo,
  trashWithUndo,
  updateWithUndo,
  type Undo,
} from '@/db/undo'
import { calculateBalances } from '@/domain/balance'
import { toDateString } from '@/domain/date'
import type { Account, DateString } from '@/domain/model'
import { ACCOUNT_ICONS } from './accountType'

/** 화면에서 정하는 값 */
export type AccountInput = Pick<
  Account,
  | 'groupId'
  | 'name'
  | 'includeInTotal'
  | 'isHidden'
  | 'defaultCurrency'
  | 'settlementDay'
  | 'paymentDay'
  | 'paymentAccountId'
>

/** 그대로 보여줄 수 있는 안내 */
export class AccountError extends Error {}

async function getIconName(groupId: string): Promise<string> {
  const group = await db.accountGroups.get(groupId)
  return ACCOUNT_ICONS[group?.type ?? 'etc']
}

/** @param balance 지금 잔액. 이보다 전 날짜로 적는 내역은 이미 반영된 것으로 본다. */
export async function createAccount(
  input: AccountInput,
  balance: number,
): Promise<Undo> {
  const entity = createEntity()
  return addWithUndo(db.accounts, {
    ...entity,
    ...input,
    icon: await getIconName(input.groupId),
    color: 'cat-8',
    currency: 'KRW',
    initialBalance: balance,
    initialDate: toDateString(new Date()),
    // 새로 만든 것이 뒤로 간다.
    order: entity.createdAt,
  })
}

export async function updateAccount(
  id: string,
  input: AccountInput,
): Promise<Undo> {
  return updateWithUndo(db.accounts, id, {
    ...input,
    icon: await getIconName(input.groupId),
  })
}

/** 내역은 남고 잔액만 자산에서 빠진다. */
export async function deleteAccount(id: string): Promise<Undo> {
  const [accounts, rules, favorites] = await Promise.all([
    db.accounts.toArray(),
    db.recurringRules.toArray(),
    db.favorites.toArray(),
  ])
  if (!accounts.some((a) => a.id !== id && !a.deletedAt && !a.isHidden)) {
    throw new AccountError('내역을 적을 계좌가 하나는 있어야 해요.')
  }
  const isUsed = [...rules, ...favorites].some(
    ({ deletedAt, template }) =>
      !deletedAt && (template.accountId === id || template.toAccountId === id),
  )
  if (isUsed) {
    throw new AccountError(
      '반복 거래나 빠른 입력에서 쓰고 있어요. 먼저 그쪽을 정리해 주세요.',
    )
  }
  return trashWithUndo(db.accounts, id)
}

/**
 * 실제 잔액과 다른 만큼을 '잔액 보정' 거래로 남긴다. 수입·지출 통계에는 들어가지 않는다.
 * @returns 이미 같으면 undefined
 */
export function adjustBalance(
  accountId: string,
  actual: number,
  today: DateString,
): Promise<Undo | undefined> {
  // 화면이 낡았을 수 있어 저장하는 순간의 잔액으로 계산한다.
  return db.transaction('rw', db.accounts, db.transactions, async () => {
    const account = await db.accounts.get(accountId)
    if (!account) throw new AccountError('이미 없는 계좌예요.')
    const balance = calculateBalances(
      [account],
      await db.transactions.toArray(),
      today,
    ).get(accountId)
    const difference = actual - (balance ?? 0)
    if (difference === 0) return undefined
    return addWithUndo(db.transactions, {
      ...createEntity(),
      kind: 'adjust',
      date: today,
      time: format(new Date(), 'HH:mm'),
      amount: difference,
      accountId,
      content: '',
      memo: '',
      tagIds: [],
      photoIds: [],
      source: 'manual',
    })
  })
}
