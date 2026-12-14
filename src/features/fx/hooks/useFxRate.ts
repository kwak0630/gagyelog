import { useQuery } from '@tanstack/react-query'
import type { CurrencyCode, DateString } from '@/domain/model'
import { getRate } from '../lib/getRate'

/** 원화면 조회하지 않는다. data가 null이면 쓸 수 있는 환율이 없다. */
export function useFxRate(date: DateString, currency: CurrencyCode) {
  return useQuery({
    queryKey: ['fx-rate', date, currency],
    queryFn: () => getRate(date, currency),
    enabled: currency !== 'KRW' && date !== '',
    // 오프라인에서도 저장된 환율을 찾아야 하므로 항상 실행한다.
    networkMode: 'always',
    // 다시 물을지는 getRate가 정한다.
    staleTime: 0,
    retry: false,
  })
}
