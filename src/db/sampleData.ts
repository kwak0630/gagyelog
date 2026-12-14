import { addDays, subMonths } from 'date-fns'
import { toDate, toDateString } from '@/domain/date'
import type {
  Account,
  Budget,
  DateString,
  Favorite,
  RecurringRule,
  Transaction,
  TransactionTemplate,
} from '@/domain/model'
import { db } from './db'
import { createEntity } from './entity'
import { createSeedData, PROFILE_ID } from './seed'

// 개발 서버의 /dev/data에서만 쓰는 예시 데이터

type TransactionInput = Pick<
  Transaction,
  'kind' | 'date' | 'amount' | 'accountId' | 'content'
> &
  Partial<Transaction>

const transaction = (input: TransactionInput): Transaction => ({
  ...createEntity(),
  memo: '',
  tagIds: [],
  photoIds: [],
  source: 'manual',
  ...input,
})

/** [며칠마다, 분류, 내용, 금액, 시각] */
const HABITS: [number, string, string, number, string][] = [
  [1, '식비', '점심', 9_000, '12:40'],
  [2, '식비', '아메리카노', 4_500, '13:15'],
  [2, '교통', '지하철', 1_550, '08:30'],
  [5, '식비', '배달 저녁', 21_000, '19:20'],
  [7, '생활', '마트 장보기', 48_300, '18:05'],
  [11, '문화', '영화', 15_000, '20:00'],
  [17, '쇼핑', '겨울옷', 69_000, '15:30'],
  [23, '의료', '병원', 12_400, '10:10'],
]

export function createSampleData(today: DateString) {
  const seed = createSeedData()
  const categoryId = (name: string) =>
    seed.categories.find((category) => category.name === name)?.id
  const [, bank] = seed.accounts
  const card: Account = {
    ...bank,
    ...createEntity(),
    groupId: seed.accountGroups.find(({ type }) => type === 'card')?.id ?? '',
    name: '신용카드',
    icon: 'credit-card',
    order: 2,
    settlementDay: 11,
    paymentDay: 25,
    paymentAccountId: bank.id,
  }

  const transactions: Transaction[] = []
  for (let daysAgo = 0; daysAgo <= 120; daysAgo++) {
    const date = toDateString(addDays(toDate(today), -daysAgo))
    for (const [every, category, content, amount, time] of HABITS) {
      if (daysAgo % every !== 0 || (every > 5 && daysAgo === 0)) continue
      transactions.push(
        transaction({
          kind: 'expense',
          date,
          time,
          content,
          // 날마다 조금씩 다르되 실행할 때마다 같은 금액
          amount: amount + ((daysAgo * 7) % 5) * 100,
          accountId: card.id,
          categoryId: categoryId(category),
        }),
      )
    }
    if (date.endsWith('-25')) {
      transactions.push(
        transaction({
          kind: 'income',
          date,
          time: '09:00',
          content: '월급',
          amount: 2_850_000,
          accountId: bank.id,
          categoryId: categoryId('급여'),
        }),
      )
    }
  }

  const rule = (
    dayOfMonth: number,
    template: Omit<TransactionTemplate, 'memo' | 'tagIds' | 'photoIds'>,
  ): RecurringRule => ({
    ...createEntity(),
    template: { memo: '', tagIds: [], photoIds: [], ...template },
    freq: 'monthly',
    interval: 1,
    dayOfMonth,
    startDate: toDateString(subMonths(toDate(today), 4)),
    lastGeneratedDate: today,
  })

  const favorite = (
    order: number,
    content: string,
    amount: number,
    category: string,
  ): Favorite => ({
    ...createEntity(),
    order,
    template: {
      kind: 'expense',
      content,
      amount,
      accountId: card.id,
      categoryId: categoryId(category),
      memo: '',
      tagIds: [],
      photoIds: [],
    },
  })

  const budget: Budget = {
    ...createEntity(),
    period: 'month',
    amount: 900_000,
    startMonth: toDateString(subMonths(toDate(today), 4)).slice(0, 7),
    carryOver: false,
  }

  return {
    accounts: [...seed.accounts, card],
    transactions,
    recurringRules: [
      rule(15, {
        kind: 'expense',
        content: '영상 구독',
        amount: 18_778,
        accountId: card.id,
        categoryId: categoryId('구독'),
        fx: {
          currency: 'USD',
          originalAmount: 1349,
          rate: '1392',
          rateDate: today,
          rateSource: 'api',
          status: 'estimated',
        },
      }),
      rule(20, {
        kind: 'expense',
        content: '휴대폰 요금',
        amount: 39_000,
        accountId: card.id,
        categoryId: categoryId('생활'),
      }),
      rule(25, {
        kind: 'transfer',
        content: '신용카드 결제',
        amount: 642_300,
        accountId: bank.id,
        toAccountId: card.id,
      }),
    ],
    budgets: [budget],
    favorites: [
      favorite(0, '지하철', 1_550, '교통'),
      favorite(1, '아메리카노', 4_500, '식비'),
      favorite(2, '점심', 9_000, '식비'),
    ],
  }
}

/** 거래·계좌·반복·예산을 비우고 예시 데이터로 바꾼다. */
export async function replaceWithSampleData(today: DateString) {
  const sample = createSampleData(today)
  await db.transaction(
    'rw',
    [
      db.accounts,
      db.transactions,
      db.recurringRules,
      db.budgets,
      db.favorites,
      db.profiles,
    ],
    async () => {
      for (const [name, rows] of Object.entries(sample)) {
        await db.table(name).clear()
        await db.table(name).bulkAdd(rows)
      }
      await db.profiles.update(PROFILE_ID, { name: '샐리' })
    },
  )
}

/** DB를 지우고 처음 상태로 다시 만든다. */
export async function resetDatabase() {
  await db.delete()
  await db.open()
}
