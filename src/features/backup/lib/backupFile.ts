import type { Appearance } from '@/features/settings'
import type { Profile } from '@/domain/model'

/** 백업 형식의 버전. 저장하는 모양을 바꾸면 올리고 parseBackup에서 옛 형식을 바꿔 준다. */
export const BACKUP_VERSION = 1

// 환율(fxRates)은 다시 받을 수 있는 캐시라 넣지 않는다. 거래에 쓴 환율은 거래에 들어 있다.
export const BACKUP_TABLES = [
  'accountGroups',
  'accounts',
  'categories',
  'transactions',
  'recurringRules',
  'budgets',
  'favorites',
  'tags',
  'settings',
  'profiles',
] as const
export type BackupTable = (typeof BACKUP_TABLES)[number]

type Row = Record<string, unknown> & { id: string }
export type BackupData = Record<BackupTable, Row[]>

export interface Backup {
  app: 'gagyelog'
  version: number
  /** epoch ms */
  createdAt: number
  appearance?: Partial<Record<keyof Appearance, unknown>>
  data: BackupData
}

export type ParsedBackup =
  { ok: true; backup: Backup } | { ok: false; message: string }

const fail = (message: string): ParsedBackup => ({ ok: false, message })

/** 복원하면 지금 장부가 지워지므로, 쓸 수 없는 파일은 여기서 모두 걸러낸다. */
export function parseBackup(text: string): ParsedBackup {
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    return fail('가계log 백업 파일이 아니에요.')
  }
  if (!isRecord(file) || file.app !== 'gagyelog' || !isRecord(file.data)) {
    return fail('가계log 백업 파일이 아니에요.')
  }
  if (!isInteger(file.version) || !isInteger(file.createdAt)) {
    return fail('백업 파일이 손상됐어요.')
  }
  if (file.version > BACKUP_VERSION) {
    return fail('더 새로운 앱에서 만든 백업이에요. 앱을 업데이트해 주세요.')
  }

  const data: Partial<BackupData> = {}
  for (const table of BACKUP_TABLES) {
    const rows = file.data[table]
    if (!Array.isArray(rows)) return fail('백업 파일이 손상됐어요.')
    const ids = new Set<string>()
    for (const row of rows) {
      if (!isRow(row) || ids.has(row.id) || !CHECKS[table](row)) {
        return fail('백업 파일이 손상됐어요.')
      }
      ids.add(row.id)
    }
    data[table] = rows as Row[]
  }
  if (data.settings?.length !== 1 || data.profiles?.length !== 1) {
    return fail('백업 파일이 손상됐어요.')
  }

  return {
    ok: true,
    backup: {
      app: 'gagyelog',
      version: file.version,
      createdAt: file.createdAt,
      appearance: isRecord(file.appearance) ? file.appearance : undefined,
      data: data as BackupData,
    },
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isInteger = (value: unknown): value is number =>
  Number.isSafeInteger(value)
const isString = (value: unknown): value is string => typeof value === 'string'
const isBoolean = (value: unknown) => typeof value === 'boolean'
const isDate = (value: unknown) =>
  isString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value)
const isDay = (value: unknown) => isInteger(value) && value >= 1 && value <= 31
const isOptional = (check: (value: unknown) => boolean) => (value: unknown) =>
  value === undefined || check(value)

const isRow = (value: unknown): value is Row =>
  isRecord(value) &&
  isString(value.id) &&
  value.id !== '' &&
  isInteger(value.createdAt) &&
  isInteger(value.updatedAt) &&
  isOptional(isInteger)(value.deletedAt)

const isForeignAmount = (value: unknown) =>
  isRecord(value) &&
  isString(value.currency) &&
  isInteger(value.originalAmount) &&
  isString(value.rate) &&
  /^\d+(\.\d+)?$/.test(value.rate) &&
  isDate(value.rateDate)

const isTemplate = (value: unknown) =>
  isRecord(value) &&
  ['income', 'expense', 'transfer', 'adjust'].includes(String(value.kind)) &&
  isInteger(value.amount) &&
  isOptional(isInteger)(value.fee) &&
  isOptional(isForeignAmount)(value.fx) &&
  isString(value.accountId) &&
  isString(value.content) &&
  isString(value.memo) &&
  Array.isArray(value.tagIds) &&
  value.tagIds.every(isString)

/** 틀리면 화면이 멈추거나 잔액이 망가지는 값만 확인한다. */
const CHECKS: Record<BackupTable, (row: Row) => boolean> = {
  accountGroups: (row) => isString(row.name) && isString(row.type),
  accounts: (row) =>
    isString(row.name) &&
    isString(row.groupId) &&
    isInteger(row.initialBalance) &&
    isDate(row.initialDate) &&
    isBoolean(row.includeInTotal) &&
    isBoolean(row.isHidden) &&
    isOptional(isDay)(row.settlementDay) &&
    isOptional(isDay)(row.paymentDay),
  categories: (row) => isString(row.name) && isString(row.kind),
  transactions: (row) => isTemplate(row) && isDate(row.date),
  recurringRules: (row) =>
    isTemplate(row.template) &&
    ['daily', 'weekly', 'monthly', 'yearly'].includes(String(row.freq)) &&
    isInteger(row.interval) &&
    row.interval >= 1 &&
    isDate(row.startDate) &&
    isOptional(isDate)(row.endDate) &&
    isOptional(isDate)(row.lastGeneratedDate) &&
    isOptional((day) => day === 'last' || isDay(day))(row.dayOfMonth) &&
    isOptional(isInteger)(row.weekday),
  budgets: (row) =>
    isInteger(row.amount) &&
    isString(row.startMonth) &&
    /^\d{4}-\d{2}$/.test(row.startMonth),
  favorites: (row) => isTemplate(row.template) && isInteger(row.order),
  tags: (row) => isString(row.name),
  settings: (row) =>
    isDay(row.monthStartDay) && (row.weekStart === 0 || row.weekStart === 1),
  profiles: (row) => isString(row.name) && isOptional(isString)(row.avatar),
}

// ── 프로필 사진: JSON에 넣기 위해 data URL로 바꾼다 ──

export async function encodeProfile(profile: Profile): Promise<Row> {
  const { avatar, ...rest } = profile
  return { ...rest, ...(avatar && { avatar: await toDataUrl(avatar) }) }
}

export function decodeProfile(row: Row): Row {
  const { avatar, ...rest } = row
  const blob = isString(avatar) ? fromDataUrl(avatar) : undefined
  return { ...rest, ...(blob && { avatar: blob }) }
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('사진을 읽지 못했어요.'))
    reader.readAsDataURL(blob)
  })
}

/** 사진이 깨졌으면 사진만 버리고 장부는 살린다. */
function fromDataUrl(url: string): Blob | undefined {
  const [, type, base64] =
    /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(url) ?? []
  if (!base64) return undefined
  try {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
    return new Blob([bytes], { type })
  } catch {
    return undefined
  }
}
