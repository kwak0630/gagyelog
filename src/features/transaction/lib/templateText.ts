import type { Category, TransactionTemplate } from '@/domain/model'
import { formatForeignMoney, formatMoney } from '@/domain/money'

/** 내용이 없으면 분류 이름으로 부른다. */
export function getTemplateTitle(
  { content, categoryId, kind }: TransactionTemplate,
  categories: readonly Category[],
): string {
  if (content) return content
  const category = categories.find(({ id }) => id === categoryId)
  if (category) return category.name
  return kind === 'transfer' ? '이체' : kind === 'income' ? '수입' : '지출'
}

export const getTemplateAmount = ({ fx, amount }: TransactionTemplate) =>
  fx
    ? formatForeignMoney(Math.abs(fx.originalAmount), fx.currency)
    : `${formatMoney(Math.abs(amount))}원`
