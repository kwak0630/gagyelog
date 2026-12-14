import type { Account, Transaction, TransactionTemplate } from './model'

// 테스트에서 관심 있는 값만 적기 위한 기본값
const entity = { createdAt: 0, updatedAt: 0, deviceId: 'test' }

export function makeAccount(patch: Partial<Account>): Account {
  return {
    ...entity,
    id: 'bank',
    groupId: 'group',
    name: '통장',
    icon: 'landmark',
    color: 'cat-1',
    currency: 'KRW',
    initialBalance: 0,
    initialDate: '1970-01-01',
    includeInTotal: true,
    isHidden: false,
    order: 0,
    ...patch,
  }
}

export function makeTransaction(patch: Partial<Transaction>): Transaction {
  return {
    ...entity,
    id: 'transaction',
    kind: 'expense',
    date: '2026-12-14',
    amount: 0,
    accountId: 'bank',
    content: '',
    memo: '',
    tagIds: [],
    photoIds: [],
    source: 'manual',
    ...patch,
  }
}

export function makeTemplate(
  patch: Partial<TransactionTemplate> = {},
): TransactionTemplate {
  return {
    kind: 'expense',
    amount: 0,
    accountId: 'bank',
    content: '',
    memo: '',
    tagIds: [],
    photoIds: [],
    ...patch,
  }
}
