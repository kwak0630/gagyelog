import { Dexie, type Table } from 'dexie'
import type {
  Account,
  AccountGroup,
  Budget,
  Category,
  Favorite,
  FxRate,
  Profile,
  RecurringRule,
  Settings,
  Snapshot,
  SnapshotFile,
  Tag,
  Transaction,
} from '@/domain/model'
import { createSeedData } from './seed'

// 컴포넌트는 useLiveQuery로 읽기만 하고, 쓰기는 features/*/lib의 함수를 거친다.
export const db = new Dexie('gagyelog') as Dexie & {
  accountGroups: Table<AccountGroup, string>
  accounts: Table<Account, string>
  categories: Table<Category, string>
  transactions: Table<Transaction, string>
  recurringRules: Table<RecurringRule, string>
  budgets: Table<Budget, string>
  fxRates: Table<FxRate, [date: string, base: string, quote: string]>
  favorites: Table<Favorite, string>
  tags: Table<Tag, string>
  settings: Table<Settings, string>
  profiles: Table<Profile, string>
  snapshots: Table<Snapshot, string>
  snapshotFiles: Table<SnapshotFile, string>
}

// 배포한 뒤에는 이 버전을 고치지 않고 version(2)를 더한다.
// 챌린지·문자 등의 테이블은 그 기능을 만들 때 더한다.
db.version(1).stores({
  accountGroups: 'id',
  accounts: 'id, groupId',
  categories: 'id, kind',
  transactions:
    'id, date, [accountId+date], [toAccountId+date], [categoryId+date], updatedAt',
  recurringRules: 'id',
  budgets: 'id, startMonth',
  fxRates: '[date+base+quote]',
  settings: 'id',
  profiles: 'id',
})

db.version(2).stores({
  fxRates: '[date+base+quote], base',
  favorites: 'id',
  tags: 'id, name',
})

db.version(3).stores({
  snapshots: 'id',
  snapshotFiles: 'id',
})

// DB를 처음 만들 때 한 번만 실행된다. 같은 트랜잭션 안이어야 하므로 await를 쓰지 않는다.
db.on('populate', (tx) => {
  for (const [table, rows] of Object.entries(createSeedData())) {
    tx.table(table).bulkAdd(rows)
  }
})
