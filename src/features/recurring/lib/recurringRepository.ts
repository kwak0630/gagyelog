import { addYears } from 'date-fns'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import {
  addWithUndo,
  trashWithUndo,
  updateWithUndo,
  type Undo,
} from '@/db/undo'
import { toDate, toDateString } from '@/domain/date'
import type {
  DateString,
  RecurringRule,
  Transaction,
  TransactionTemplate,
} from '@/domain/model'
import { getPendingDates } from '@/domain/recurring'
import { getRate, revalueTemplate } from '@/features/fx'
import { toRepeatChoice, toSchedule, type RepeatChoice } from './repeat'

/** 다음 결제일. 몇 년에 한 번인 규칙도 찾도록 넉넉히 본다. */
export function getNextDate(rule: RecurringRule): DateString | undefined {
  const { startDate, lastGeneratedDate, interval } = rule
  const from =
    lastGeneratedDate && lastGeneratedDate > startDate
      ? lastGeneratedDate
      : startDate
  const until = toDateString(addYears(toDate(from), interval + 1))
  return getPendingDates(rule, from, until)[0]
}

/** @returns 만든 규칙과 되돌리는 함수 */
export async function createRule(
  template: TransactionTemplate,
  choice: RepeatChoice,
  date: DateString,
  /** 이 날짜까지는 이미 거래로 적었다. */
  lastGeneratedDate?: DateString,
): Promise<{ id: string; undo: Undo }> {
  const rule: RecurringRule = {
    ...createEntity(),
    template,
    ...toSchedule(choice, date),
    lastGeneratedDate,
  }
  return { id: rule.id, undo: await addWithUndo(db.recurringRules, rule) }
}

/** @param nextDate 다음 결제일. 바꾸지 않았으면 원래 주기를 그대로 둔다. */
export function updateRule(
  rule: RecurringRule,
  template: TransactionTemplate,
  choice: RepeatChoice,
  nextDate: DateString,
): Promise<Undo> {
  const isSameSchedule =
    choice === toRepeatChoice(rule) && nextDate === getNextDate(rule)
  return updateWithUndo(db.recurringRules, rule.id, {
    template,
    ...(isSameSchedule ? {} : toSchedule(choice, nextDate)),
  })
}

export const stopRule = (id: string): Promise<Undo> =>
  trashWithUndo(db.recurringRules, id)

/**
 * 결제일이 된 반복 거래를 실제 거래로 만든다. 여러 번 불러도 한 번만 만든다.
 * @returns 새로 만든 거래 수
 */
export async function generateDueTransactions(
  today: DateString,
): Promise<number> {
  const rules = await db.recurringRules.toArray()
  let count = 0

  for (const rule of rules) {
    if (rule.deletedAt) continue
    const dates = getPendingDates(rule, rule.startDate, today)
    if (dates.length === 0) continue

    // 환율 조회는 DB 트랜잭션 안에서 할 수 없어 먼저 끝낸다.
    const transactions: Transaction[] = []
    for (const date of dates) {
      transactions.push({
        ...createEntity(),
        ...(await revalueTemplate(rule.template, date)),
        date,
        source: 'recurring',
        recurringRuleId: rule.id,
      })
    }

    count += await db.transaction(
      'rw',
      db.recurringRules,
      db.transactions,
      async () => {
        // 조회하는 사이에 다른 탭이 만들었거나 사용자가 규칙을 고쳤으면 건너뛴다.
        const current = await db.recurringRules.get(rule.id)
        if (current?.updatedAt !== rule.updatedAt) return 0
        await db.transactions.bulkAdd(transactions)
        await db.recurringRules.update(rule.id, {
          lastGeneratedDate: dates[dates.length - 1],
          updatedAt: Math.max(Date.now(), rule.updatedAt + 1),
        })
        return transactions.length
      },
    )
  }
  return count
}

/** 예정 거래의 예상 원화를 맞추기 위해 쓰고 있는 통화의 오늘 환율을 받아 둔다. */
export async function refreshRates(today: DateString): Promise<void> {
  const rules = await db.recurringRules.toArray()
  const currencies = new Set(
    rules.flatMap(({ deletedAt, template }) =>
      !deletedAt && template.fx ? [template.fx.currency] : [],
    ),
  )
  await Promise.all([...currencies].map((currency) => getRate(today, currency)))
}
