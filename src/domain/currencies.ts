import type { CurrencyCode } from './model'

/** 고를 수 있는 통화. 모두 유럽중앙은행이 환율을 고시한다. 자주 쓰는 순서 */
export const CURRENCIES: { code: CurrencyCode; name: string }[] = [
  { code: 'KRW', name: '원' },
  { code: 'USD', name: '미국 달러' },
  { code: 'JPY', name: '일본 엔' },
  { code: 'EUR', name: '유로' },
  { code: 'CNY', name: '중국 위안' },
  { code: 'GBP', name: '영국 파운드' },
  { code: 'HKD', name: '홍콩 달러' },
  { code: 'SGD', name: '싱가포르 달러' },
  { code: 'THB', name: '태국 바트' },
  { code: 'PHP', name: '필리핀 페소' },
  { code: 'MYR', name: '말레이시아 링깃' },
  { code: 'IDR', name: '인도네시아 루피아' },
  { code: 'AUD', name: '호주 달러' },
  { code: 'NZD', name: '뉴질랜드 달러' },
  { code: 'CAD', name: '캐나다 달러' },
  { code: 'CHF', name: '스위스 프랑' },
]
