import type { Account, Category, Tag, Transaction } from '@/domain/model'

export interface SearchSources {
  transactions: Transaction[]
  accounts: Account[]
  categories: Category[]
  tags: Tag[]
}

/**
 * 띄어쓰기로 나눈 말이 모두 들어 있는 거래를 찾는다.
 * 내용, 메모, 태그, 분류, 계좌 이름에서 찾고, 숫자는 금액과 똑같아도 찾는다.
 * '#여행'처럼 적으면 태그에서만 찾는다.
 */
export function searchTransactions(
  { transactions, accounts, categories, tags }: SearchSources,
  query: string,
): Transaction[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return []

  const names = new Map(
    [...accounts, ...categories].map(({ id, name }) => [id, normalize(name)]),
  )
  const tagNames = new Map(
    tags
      .filter((t) => !t.deletedAt)
      .map(({ id, name }) => [id, normalize(name)]),
  )

  return transactions.filter((transaction) => {
    if (transaction.deletedAt) return false
    const { amount, accountId, toAccountId, categoryId } = transaction
    const ownTags = transaction.tagIds.map((id) => tagNames.get(id) ?? '')
    const texts = [
      normalize(transaction.content),
      normalize(transaction.memo),
      ...ownTags,
      ...[accountId, toAccountId, categoryId].map(
        (id) => names.get(id ?? '') ?? '',
      ),
    ]
    return terms.every((term) => {
      if (term.startsWith('#')) {
        return ownTags.some((name) => name.includes(term.slice(1)) && name)
      }
      return (
        texts.some((text) => text.includes(term)) ||
        term.replace(/[,원]/g, '') === String(Math.abs(amount))
      )
    })
  })
}

// 맥에서 붙여넣은 한글은 자모가 나뉘어 있을 수 있어 합친 뒤 비교한다.
const normalize = (text: string) => text.normalize('NFC').toLowerCase()
