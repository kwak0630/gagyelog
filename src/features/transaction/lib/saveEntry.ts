import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import {
  addWithUndo,
  trashWithUndo,
  updateWithUndo,
  type Undo,
} from '@/db/undo'
import type { DateString, RecurringRule, Transaction } from '@/domain/model'
import {
  createRule,
  generateDueTransactions,
  stopRule,
  updateRule,
  type RepeatChoice,
} from '@/features/recurring'
import { toTemplate, type TransactionInput } from './entryDraft'
import { addFavorite } from './favoriteRepository'

/** 입력 시트로 다루는 대상 */
export type EntryTarget =
  | { type: 'new' }
  | { type: 'transaction'; transaction: Transaction }
  | { type: 'rule'; rule: RecurringRule }

interface EntryOptions {
  tagNames: string[]
  repeat: RepeatChoice | 'none'
  isFavorite: boolean
  today: DateString
}

/** 이름으로 태그를 찾고 없으면 만든다. */
async function getTagIds(names: readonly string[]): Promise<string[]> {
  const ids: string[] = []
  for (const name of names) {
    const tag = await db.tags.where('name').equals(name).first()
    if (tag && !tag.deletedAt) {
      ids.push(tag.id)
    } else {
      ids.push(await db.tags.add({ ...createEntity(), name }))
    }
  }
  return ids
}

export async function saveEntry(
  target: EntryTarget,
  entry: TransactionInput,
  { tagNames, repeat, isFavorite, today }: EntryOptions,
): Promise<Undo> {
  const undos: Undo[] = []

  // 중간에 실패하면 아무것도 남지 않게 한 번에 저장한다.
  await db.transaction(
    'rw',
    [db.transactions, db.recurringRules, db.favorites, db.tags],
    async () => {
      const input = { ...entry, tagIds: await getTagIds(tagNames) }

      if (target.type === 'rule') {
        const choice = repeat === 'none' ? 'monthly' : repeat
        undos.push(
          await updateRule(target.rule, toTemplate(input), choice, input.date),
        )
        return
      }

      if (isFavorite) undos.push(await addFavorite(toTemplate(input)))

      if (target.type === 'transaction') {
        undos.push(
          await updateWithUndo(db.transactions, target.transaction.id, input),
        )
        return
      }

      if (repeat === 'none') {
        undos.push(await addTransaction(input))
        return
      }

      const isFuture = input.date > today
      const { id: recurringRuleId, undo } = await createRule(
        toTemplate(input),
        repeat,
        input.date,
        isFuture ? undefined : input.date,
      )
      if (!isFuture) await addTransaction({ ...input, recurringRuleId })
      undos.push(undo, async () => {
        // 지난 날짜부터 시작해 한꺼번에 만들어진 거래까지 지운다.
        await db.transactions
          .filter((t) => t.recurringRuleId === recurringRuleId)
          .delete()
      })
    },
  )

  if (target.type !== 'transaction' && repeat !== 'none') {
    await generateDueTransactions(today)
  }
  return async () => {
    for (const undo of undos.reverse()) await undo()
  }
}

const addTransaction = (input: TransactionInput): Promise<Undo> =>
  addWithUndo(db.transactions, { ...createEntity(), ...input })

/** 거래는 휴지통으로 옮기고, 반복은 앞으로의 결제만 그만둔다. */
export function removeEntry(
  target: Exclude<EntryTarget, { type: 'new' }>,
): Promise<Undo> {
  return target.type === 'rule'
    ? stopRule(target.rule.id)
    : trashWithUndo(db.transactions, target.transaction.id)
}
