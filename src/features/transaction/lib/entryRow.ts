import { db } from '@/db/db'
import { convertToKrw } from '@/domain/fx'
import type {
  Account,
  Category,
  CurrencyCode,
  DateString,
  RecurringRule,
  Tag,
  Transaction,
  TransactionKind,
  TransactionTemplate,
} from '@/domain/model'
import { formatForeignMoney } from '@/domain/money'
import { getScheduledTransactions } from '@/domain/recurring'
import { getLatestRates } from '@/features/fx'
import type { EntrySheetTarget } from '@/stores/uiStore'

/** id로 저장된 값을 화면의 이름으로 바꾸는 데 필요한 것 */
export interface EntryRowSources {
  accounts: Account[]
  categories: Category[]
  tags: Tag[]
  /** 통화별 가장 최근 환율. 예정 거래의 예상 원화에 쓴다. */
  latestRates: ReadonlyMap<CurrencyCode, string>
}

/** 목록에 한 줄로 보여줄 거래. 저장된 거래와 반복 규칙의 예정 거래를 함께 다룬다. */
export interface EntryRow {
  id: string
  /** 누르면 고칠 대상 */
  target: EntrySheetTarget
  date: DateString
  time?: string
  kind: TransactionKind
  title: string
  meta: string[]
  amount: number
  /** 이체 수수료 */
  fee?: number
  iconName?: string
  /** 아직 오지 않은 거래 */
  isScheduled: boolean
  /** 원화 금액이 아직 확정되지 않은 외화 거래 */
  isEstimated: boolean
}

const KIND_TITLES: Record<TransactionKind, string> = {
  expense: '지출',
  income: '수입',
  transfer: '이체',
  adjust: '잔액 보정',
}
const KIND_ICONS: Partial<Record<TransactionKind, string>> = {
  transfer: 'arrow-left-right',
  adjust: 'scale',
}

export async function loadEntryRowSources(): Promise<EntryRowSources> {
  const [accounts, categories, tags, latestRates] = await Promise.all([
    db.accounts.toArray(),
    db.categories.toArray(),
    db.tags.toArray(),
    getLatestRates(),
  ])
  return { accounts, categories, tags, latestRates }
}

export function createEntryRowBuilder(
  sources: EntryRowSources,
  today: DateString,
) {
  const accountNames = new Map(sources.accounts.map((a) => [a.id, a.name]))
  const categories = new Map(sources.categories.map((c) => [c.id, c]))
  const tagNames = new Map(
    sources.tags.filter((t) => !t.deletedAt).map((t) => [t.id, t.name]),
  )

  function toRow(
    id: string,
    date: DateString,
    source: TransactionTemplate & { time?: string },
    isScheduled: boolean,
    target: EntrySheetTarget,
  ): EntryRow {
    const { kind, amount, fee, fx, time } = source
    const category = categories.get(source.categoryId ?? '')
    const from = accountNames.get(source.accountId)
    const to = accountNames.get(source.toAccountId ?? '')
    return {
      id,
      target,
      date,
      time,
      kind,
      title: source.content || category?.name || KIND_TITLES[kind],
      meta: [
        fx && formatForeignMoney(fx.originalAmount, fx.currency),
        category?.name,
        kind === 'transfer' && from && to ? `${from} → ${to}` : from,
        source.installment &&
          source.installment.months >= 2 &&
          `${source.installment.months}개월 할부`,
        time,
        !isScheduled && fx?.needsCheck && '환율 확인 필요',
        ...source.tagIds.map((tagId) => {
          const name = tagNames.get(tagId)
          return name && `#${name}`
        }),
      ].filter((text): text is string => Boolean(text)),
      amount,
      fee,
      iconName: KIND_ICONS[kind] ?? category?.icon,
      isScheduled,
      isEstimated: Boolean(fx) && (isScheduled || fx?.status === 'estimated'),
    }
  }

  function estimate(template: TransactionTemplate): TransactionTemplate {
    const { fx } = template
    const rate = fx && sources.latestRates.get(fx.currency)
    if (!rate) return template
    return {
      ...template,
      amount: convertToKrw(fx.originalAmount, fx.currency, rate),
    }
  }

  return {
    fromTransaction: (transaction: Transaction): EntryRow =>
      toRow(
        transaction.id,
        transaction.date,
        transaction,
        transaction.date > today,
        { type: 'transaction', id: transaction.id },
      ),
    /** 반복 규칙에서 to까지의 예정 거래를 계산한다. 저장하지 않는다. */
    fromRules: (rules: readonly RecurringRule[], to: DateString): EntryRow[] =>
      getScheduledTransactions(rules, today, to).map(({ rule, date }) =>
        toRow(`${rule.id}:${date}`, date, estimate(rule.template), true, {
          type: 'rule',
          id: rule.id,
        }),
      ),
  }
}

/** 늦은 시각부터, 시각이 같으면 나중에 적은 것부터 */
export const byLatest = (a: Transaction, b: Transaction): number =>
  b.date.localeCompare(a.date) ||
  (b.time ?? '').localeCompare(a.time ?? '') ||
  b.createdAt - a.createdAt
