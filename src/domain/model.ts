// ── 공통 ──

/** 로컬 시간대 기준 'YYYY-MM-DD' */
export type DateString = string
/** 'YYYY-MM' */
export type MonthString = string
/** ISO 4217 통화 코드. 예: 'USD' */
export type CurrencyCode = string

export interface Entity {
  /** UUID v7 */
  id: string
  /** epoch ms */
  createdAt: number
  updatedAt: number
  /** 값이 있으면 휴지통에 있는 항목 */
  deletedAt?: number
  deviceId: string
}

// ── 자산 ──

export type AccountGroupType =
  'cash' | 'bank' | 'card' | 'saving' | 'invest' | 'loan' | 'etc'

export interface AccountGroup extends Entity {
  name: string
  type: AccountGroupType
  order: number
}

export interface Account extends Entity {
  groupId: string
  name: string
  icon: string
  color: string
  currency: CurrencyCode
  /** initialDate가 시작될 때의 잔액. 그 전 거래는 이미 반영된 것으로 본다. */
  initialBalance: number
  initialDate: DateString
  includeInTotal: boolean
  isHidden: boolean
  order: number
  cardNumberTail?: string
  settlementDay?: number
  paymentDay?: number
  paymentAccountId?: string
  creditLimit?: number
  defaultCurrency?: CurrencyCode
  /** 해외 결제 수수료율(%). 환율처럼 십진 문자열로 둔다. */
  foreignFeeRate?: string
}

// ── 거래 ──

export interface Category extends Entity {
  kind: 'income' | 'expense'
  parentId?: string
  name: string
  icon: string
  /** 색값이 아니라 차트 색 토큰 이름. 예: 'cat-1' */
  color: string
  order: number
  isFixedCost?: boolean
}

export type TransactionKind = 'income' | 'expense' | 'transfer' | 'adjust'

export interface ForeignAmount {
  currency: CurrencyCode
  /** 통화별 최소 단위 정수 (USD는 센트, JPY는 엔) */
  originalAmount: number
  /** 외화 1단위의 원화 가격. 십진 문자열 */
  rate: string
  rateDate: DateString
  rateSource: 'api' | 'manual' | 'statement' | 'exchange'
  status: 'estimated' | 'confirmed'
  /** 해외 결제 수수료(원). Transaction.amount에 이미 포함된 금액이다. */
  feeAmount?: number
  /** 거래일 환율을 가져오지 못해 다른 날 환율을 쓴 상태 */
  needsCheck?: boolean
}

export interface Transaction extends Entity {
  kind: TransactionKind
  date: DateString
  /** 'HH:mm' */
  time?: string
  /** 원화 정수. 환불은 음수 지출, 잔액 보정은 늘어난 만큼(줄면 음수) */
  amount: number
  accountId: string
  toAccountId?: string
  /** 이체 수수료(원). 보내는 계좌에서 amount와 별도로 빠지고 지출로 센다. */
  fee?: number
  fx?: ForeignAmount
  categoryId?: string
  merchantId?: string
  content: string
  memo: string
  tagIds: string[]
  photoIds: string[]
  refundOf?: string
  installment?: { months: number; interestFree: boolean }
  source: 'manual' | 'sms' | 'file' | 'recurring' | 'favorite'
  sourceRefId?: string
  recurringRuleId?: string
}

/** 날짜만 정하면 거래가 되는 값. 반복 거래와 즐겨찾기가 쓴다. */
export type TransactionTemplate = Omit<
  Transaction,
  | keyof Entity
  | 'date'
  | 'time'
  | 'source'
  | 'sourceRefId'
  | 'recurringRuleId'
  | 'refundOf'
>

export interface Favorite extends Entity {
  template: TransactionTemplate
  order: number
}

export interface Tag extends Entity {
  name: string
}

export interface RecurringRule extends Entity {
  template: TransactionTemplate
  freq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  interval: number
  /** 그 달에 없는 날이면 말일로 당긴다. 생략하면 startDate의 날 */
  dayOfMonth?: number | 'last'
  /** 0(일)~6(토). 생략하면 startDate의 요일 */
  weekday?: number
  startDate: DateString
  endDate?: DateString
  /** 이 날짜까지는 실제 거래로 만들었다. */
  lastGeneratedDate?: DateString
}

export interface FxRate {
  /** 환율을 조회한 날. 휴일이면 rateDate가 이보다 앞선다. */
  date: DateString
  base: CurrencyCode
  quote: CurrencyCode
  rate: string
  /** 실제 고시일 */
  rateDate: DateString
  source: 'api' | 'manual'
  fetchedAt: number
}

// ── 예산 ──

export interface Budget extends Entity {
  period: 'month' | 'year'
  /** 생략하면 전체 예산 */
  categoryId?: string
  amount: number
  startMonth: MonthString
  carryOver: boolean
}

// ── 설정 ──

/** 테마·포인트 색·글자 크기는 첫 페인트 전에 필요해 localStorage에 따로 둔다. */
export interface Settings extends Entity {
  /** 1~31. 그 달에 없는 날이면 말일로 당긴다. */
  monthStartDay: number
  /** 0(일) 또는 1(월) */
  weekStart: 0 | 1
  cardExpenseTiming: 'use' | 'payment'
  currency: CurrencyCode
  lock: boolean
  aiParsing: boolean
  /** 마지막으로 파일에 백업한 때(epoch ms) */
  lastBackupAt?: number
  /** 이때까지는 백업 알림을 띄우지 않는다(epoch ms) */
  backupReminderFrom?: number
}

/** 이 기기에만 두는 자동 저장본. 내용은 커서 SnapshotFile에 따로 둔다. */
export interface Snapshot extends Entity {
  reason: 'daily' | 'restore'
  transactionCount: number
}

export interface SnapshotFile {
  /** Snapshot의 id */
  id: string
  /** 백업 파일과 같은 JSON */
  text: string
}

export interface Profile extends Entity {
  name: string
  avatar?: Blob
}

export const THEME_MODES = ['system', 'light', 'dark'] as const
export type ThemeMode = (typeof THEME_MODES)[number]

export const POINT_COLORS = [
  'mustard',
  'cobalt',
  'indigo',
  'teal',
  'sage',
  'terracotta',
  'coral',
  'charcoal',
] as const
export type PointColor = (typeof POINT_COLORS)[number]

export const FONT_SCALES = ['xs', 's', 'm', 'l', 'xl'] as const
export type FontScale = (typeof FONT_SCALES)[number]
