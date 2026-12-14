import { isCardAccount } from '@/db/queries'
import { convertToKrw } from '@/domain/fx'
import type { DateString, TransactionTemplate } from '@/domain/model'
import { getRate } from './getRate'

/**
 * 외화 금액은 그대로 두고 그 날짜의 환율로 원화를 다시 계산한다. 원화 거래는 그대로 돌려준다.
 * 환율을 전혀 찾지 못하면 템플릿에 남은 환율을 쓰고 확인이 필요하다고 표시한다.
 */
export async function revalueTemplate(
  template: TransactionTemplate,
  date: DateString,
): Promise<TransactionTemplate> {
  const { fx, accountId } = template
  if (!fx) return template
  const applied = (await getRate(date, fx.currency)) ?? {
    rate: fx.rate,
    rateDate: fx.rateDate,
    rateSource: 'api' as const,
    needsCheck: true,
  }
  return {
    ...template,
    amount: convertToKrw(fx.originalAmount, fx.currency, applied.rate),
    fx: {
      currency: fx.currency,
      originalAmount: fx.originalAmount,
      ...applied,
      status: (await isCardAccount(accountId)) ? 'estimated' : 'confirmed',
    },
  }
}
