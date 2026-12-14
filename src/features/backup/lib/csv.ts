import type {
  Account,
  Category,
  Tag,
  Transaction,
  TransactionKind,
} from '@/domain/model'
import { toDecimalString } from '@/domain/fx'

const KINDS: Record<TransactionKind, string> = {
  income: '수입',
  expense: '지출',
  transfer: '이체',
  adjust: '잔액 보정',
}
const HEADER = [
  '날짜',
  '시각',
  '종류',
  '내용',
  '분류',
  '금액(원)',
  '계좌',
  '받는 계좌',
  '수수료(원)',
  '통화',
  '외화 금액',
  '환율',
  '태그',
  '메모',
]

export interface CsvSources {
  transactions: Transaction[]
  accounts: Account[]
  categories: Category[]
  tags: Tag[]
}

/** 엑셀에서 바로 열리는 CSV. 금액은 종류 칸으로 구분하고, 환불은 음수 지출이다. */
export function toCsv({
  transactions,
  accounts,
  categories,
  tags,
}: CsvSources): string {
  const names = new Map(
    [...accounts, ...categories, ...tags].map(({ id, name }) => [id, name]),
  )
  const getName = (id: string | undefined) => names.get(id ?? '') ?? ''

  const rows = transactions
    .filter(({ deletedAt }) => !deletedAt)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.time ?? '').localeCompare(b.time ?? ''),
    )
    .map((t) => [
      t.date,
      t.time ?? '',
      KINDS[t.kind],
      toText(t.content),
      toText(getName(t.categoryId)),
      String(t.amount),
      toText(getName(t.accountId)),
      toText(getName(t.toAccountId)),
      t.fee ? String(t.fee) : '',
      t.fx?.currency ?? '',
      t.fx ? toDecimalString(t.fx.originalAmount, t.fx.currency) : '',
      t.fx?.rate ?? '',
      toText(t.tagIds.map(getName).filter(Boolean).join(' ')),
      toText(t.memo),
    ])

  // 맨 앞의 BOM이 있어야 엑셀이 한글을 깨뜨리지 않는다.
  return (
    '﻿' +
    [HEADER, ...rows].map((row) => row.map(quote).join(',')).join('\r\n') +
    '\r\n'
  )
}

/** 글자가 =, +, -, @로 시작하면 엑셀이 수식으로 실행하므로 작은따옴표를 붙인다. */
const toText = (text: string) => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text)

const quote = (cell: string) =>
  /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell
