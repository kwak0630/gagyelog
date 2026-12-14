import type {
  Account,
  AccountGroup,
  AccountGroupType,
  Category,
  Profile,
  Settings,
} from '@/domain/model'
import { createEntity } from './entity'

// 기본 데이터는 모든 기기에서 id가 같아야 나중에 동기화할 때 겹쳐서 늘어나지 않는다.
// UUID v7 형식을 지키되 시각은 0으로 둔다.
const presetId = (group: number, index: number) =>
  `00000000-0000-7000-8000-${group.toString().padStart(4, '0')}${index.toString().padStart(8, '0')}`

export const SETTINGS_ID = presetId(1, 1)
export const PROFILE_ID = presetId(1, 2)

const GROUPS: [AccountGroupType, string][] = [
  ['cash', '현금'],
  ['bank', '은행'],
  ['card', '카드'],
  ['saving', '저축'],
  ['invest', '투자'],
  ['loan', '대출'],
  ['etc', '기타'],
]

// 아이콘은 lucide 이름, 색은 차트 토큰 이름
const EXPENSE_CATEGORIES = [
  ['식비', 'utensils'],
  ['교통', 'train-front'],
  ['생활', 'shopping-basket'],
  ['문화', 'ticket'],
  ['쇼핑', 'shopping-bag'],
  ['의료', 'stethoscope'],
  ['구독', 'repeat'],
  ['기타', 'ellipsis'],
]
const INCOME_CATEGORIES = [
  ['급여', 'landmark'],
  ['용돈', 'gift'],
  ['이자·배당', 'percent'],
  ['기타 수입', 'ellipsis'],
]

function createCategories(
  kind: Category['kind'],
  group: number,
  presets: string[][],
): Category[] {
  return presets.map(([name, icon], index) => ({
    ...createEntity(presetId(group, index + 1)),
    kind,
    name,
    icon,
    color: `cat-${index + 1}`,
    order: index,
  }))
}

export function createSeedData() {
  const accountGroups: AccountGroup[] = GROUPS.map(([type, name], index) => ({
    ...createEntity(presetId(2, index + 1)),
    type,
    name,
    order: index,
  }))

  const account = (index: number, name: string, icon: string): Account => ({
    ...createEntity(presetId(3, index + 1)),
    groupId: accountGroups[index].id,
    name,
    icon,
    color: `cat-${index + 1}`,
    currency: 'KRW',
    initialBalance: 0,
    // 지난 거래를 나중에 적어도 잔액에 반영되도록 가장 이른 날로 둔다.
    initialDate: '1970-01-01',
    includeInTotal: true,
    isHidden: false,
    order: index,
  })

  const settings: Settings = {
    ...createEntity(SETTINGS_ID),
    monthStartDay: 1,
    weekStart: 0,
    cardExpenseTiming: 'use',
    currency: 'KRW',
    lock: false,
    aiParsing: false,
  }
  const profile: Profile = { ...createEntity(PROFILE_ID), name: '' }

  return {
    accountGroups,
    accounts: [
      account(0, '현금', 'banknote'),
      account(1, '주거래 통장', 'landmark'),
    ],
    categories: [
      ...createCategories('expense', 4, EXPENSE_CATEGORIES),
      ...createCategories('income', 5, INCOME_CATEGORIES),
    ],
    settings: [settings],
    profiles: [profile],
  }
}
