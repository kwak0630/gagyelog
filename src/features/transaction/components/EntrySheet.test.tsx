import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import { createSeedData } from '@/db/seed'
import { toDateString } from '@/domain/date'
import type { Transaction } from '@/domain/model'
import { makeTemplate, makeTransaction } from '@/domain/testing'
import { toastManager } from '@/lib/toast'
import { keepDraft } from '../lib/draftMemory'
import { useUiStore } from '@/stores/uiStore'

const today = toDateString(new Date())
const { accounts, categories } = createSeedData()
const [cash, bank] = accounts
const food = categories[0]

async function addTransaction(patch: Partial<Transaction>) {
  const transaction = makeTransaction({
    ...createEntity(),
    date: today,
    accountId: bank.id,
    ...patch,
  })
  await db.transactions.add(transaction)
  return transaction
}

async function openSheet() {
  await userEvent.click(
    await screen.findByRole('button', { name: '내역 추가' }),
  )
  const sheet = await screen.findByRole('dialog', { name: '직접 입력' })
  await within(sheet).findByRole('button', { name: '저장' })
  // 키패드는 처음엔 숨어 있고, 금액을 누르면 올라온다.
  expect(within(sheet).queryByRole('group', { name: '금액 키패드' })).toBeNull()
  await userEvent.click(
    within(sheet).getByRole('button', { name: '금액 키패드 열기' }),
  )
  return within(sheet)
}

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  // 스토어는 테스트 사이에 이어지므로 처음 상태로 되돌린다.
  useUiStore.setState(useUiStore.getInitialState())
  toastManager.close()
  keepDraft(undefined)
  await resetDatabase()
})

function renderApp() {
  render(<RouterProvider router={createMemoryRouter(routes)} />)
}

it('키패드로 적어 저장하면 홈에 나타나고 되돌릴 수 있다', async () => {
  renderApp()
  const sheet = await openSheet()
  for (const name of ['9', '00', '0', '더하기', '5', '00'])
    await userEvent.click(sheet.getByRole('button', { name }))
  expect(sheet.getByRole('status', { name: '금액' })).toHaveTextContent(
    '= 9,500원',
  )
  await userEvent.type(sheet.getByRole('textbox', { name: '내용' }), '점심')
  await userEvent.click(
    within(sheet.getByRole('group', { name: '분류' })).getByRole('radio', {
      name: '식비',
    }),
  )
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))

  const row = await screen.findByRole('button', { name: /점심.*−9,500원/ })
  expect(await db.transactions.toArray()).toMatchObject([
    { amount: 9_500, date: today, categoryId: food.id, accountId: cash.id },
  ])

  await userEvent.click(screen.getByRole('button', { name: '되돌리기' }))
  await waitFor(() => expect(row).not.toBeInTheDocument())
  expect(await db.transactions.count()).toBe(0)
})

it('저장하지 않고 닫으면 다시 열 때 이어서 적고, 새로 쓸 수도 있다', async () => {
  renderApp()
  let sheet = await openSheet()
  await userEvent.click(sheet.getByRole('button', { name: '7' }))
  await userEvent.type(sheet.getByRole('textbox', { name: '내용' }), '빵')
  await userEvent.click(sheet.getByRole('button', { name: '닫기' }))
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  )

  sheet = await openSheet()
  expect(sheet.getByRole('textbox', { name: '내용' })).toHaveValue('빵')
  expect(sheet.getByRole('status', { name: '금액' })).toHaveTextContent('7원')
  await userEvent.click(sheet.getByRole('button', { name: '새로 쓰기' }))
  expect(sheet.getByRole('textbox', { name: '내용' })).toHaveValue('')
  await userEvent.type(sheet.getByRole('textbox', { name: '내용' }), '우유')
  // 글자 칸을 누르면 키패드가 내려가고, 금액을 누르면 다시 올라온다.
  expect(sheet.queryByRole('group', { name: '금액 키패드' })).toBeNull()
  await userEvent.click(sheet.getByRole('button', { name: '금액 키패드 열기' }))
  await userEvent.click(sheet.getByRole('button', { name: '7' }))
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  await screen.findByRole('button', { name: /우유/ })

  // 저장한 뒤에는 빈 칸으로 연다.
  sheet = await openSheet()
  expect(sheet.getByRole('textbox', { name: '내용' })).toHaveValue('')
  expect(sheet.queryByRole('button', { name: '새로 쓰기' })).toBeNull()
})

it('금액 없이 저장하면 이유를 알려주고 저장하지 않는다', async () => {
  renderApp()
  const sheet = await openSheet()
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  expect(sheet.getByRole('alert')).toHaveTextContent('금액을 입력해 주세요.')
  expect(await db.transactions.count()).toBe(0)
})

it('하나 더를 누르면 시트를 닫지 않고 이어서 적는다', async () => {
  renderApp()
  const sheet = await openSheet()
  // 실제 키보드로도 금액을 넣을 수 있다
  await userEvent.click(sheet.getByRole('radio', { name: '수입' }))
  await userEvent.keyboard('1200')
  await userEvent.click(sheet.getByRole('button', { name: '하나 더' }))
  await waitFor(() =>
    expect(sheet.getByRole('status', { name: '금액' })).toHaveTextContent(
      /^0원$/,
    ),
  )
  expect(sheet.getByRole('radio', { name: '수입' })).toBeChecked()
  expect(await db.transactions.toArray()).toMatchObject([
    { kind: 'income', amount: 1_200 },
  ])
})

it('전에 적은 내용을 고르면 분류와 계좌를 채운다', async () => {
  await addTransaction({ content: '지하철', categoryId: food.id, amount: 1 })
  renderApp()
  const sheet = await openSheet()
  await userEvent.click(
    within(sheet.getByRole('group', { name: '결제수단' })).getByRole('radio', {
      name: cash.name,
    }),
  )
  await userEvent.type(sheet.getByRole('textbox', { name: '내용' }), '지하')
  await userEvent.click(sheet.getByRole('button', { name: '지하철' }))
  expect(sheet.getByRole('textbox', { name: '내용' })).toHaveValue('지하철')
  expect(
    within(sheet.getByRole('group', { name: '분류' })).getByRole('radio', {
      name: food.name,
    }),
  ).toBeChecked()
  expect(
    within(sheet.getByRole('group', { name: '결제수단' })).getByRole('radio', {
      name: bank.name,
    }),
  ).toBeChecked()
})

it('홈의 내역을 눌러 고치고, 되돌리면 원래대로 돌아온다', async () => {
  const { id } = await addTransaction({ content: '커피', amount: 4_500 })
  renderApp()
  await userEvent.click(await screen.findByRole('button', { name: /커피/ }))
  const sheet = within(await screen.findByRole('dialog', { name: '내역 수정' }))
  // 고칠 때는 키패드를 닫아 두고, 금액을 누르면 연다.
  expect(sheet.queryByRole('group', { name: '금액 키패드' })).toBeNull()
  await userEvent.click(
    await sheet.findByRole('button', { name: '금액 키패드 열기' }),
  )
  await userEvent.click(await sheet.findByRole('button', { name: '지우기' }))
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  await screen.findByRole('button', { name: /커피.*−450원/ })

  await userEvent.click(screen.getByRole('button', { name: '되돌리기' }))
  await screen.findByRole('button', { name: /커피.*−4,500원/ })
  expect(await db.transactions.get(id)).toMatchObject({ amount: 4_500 })
})

it('삭제하면 휴지통으로 옮기고 되돌릴 수 있다', async () => {
  const { id } = await addTransaction({ content: '커피', amount: 4_500 })
  renderApp()
  await userEvent.click(await screen.findByRole('button', { name: /커피/ }))
  const sheet = within(await screen.findByRole('dialog', { name: '내역 수정' }))
  await userEvent.click(await sheet.findByRole('button', { name: '삭제' }))
  await screen.findByText(/아직 적은 내역이 없어요/)
  expect((await db.transactions.get(id))?.deletedAt).toBeGreaterThan(0)

  await userEvent.click(screen.getByRole('button', { name: '되돌리기' }))
  await screen.findByRole('button', { name: /커피/ })
  expect((await db.transactions.get(id))?.deletedAt).toBeUndefined()
})

describe('외화', () => {
  const replyRate = (rate: number) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ date: '2026-12-11', rates: { KRW: rate } }),
      ),
    )

  async function enterUsd(sheet: Awaited<ReturnType<typeof openSheet>>) {
    await userEvent.selectOptions(
      sheet.getByRole('combobox', { name: '통화' }),
      'USD',
    )
    for (const name of ['2', '0', '소수점', '5'])
      await userEvent.click(sheet.getByRole('button', { name }))
  }

  it('거래일 환율로 원화를 보여주고 저장한다', async () => {
    replyRate(1392)
    renderApp()
    const sheet = await openSheet()
    await enterUsd(sheet)
    expect(await sheet.findByText('≈ 28,536원')).toBeInTheDocument()
    expect(sheet.getByText(/1 USD = 1,392원 · 12\/11 기준/)).toBeInTheDocument()
    await userEvent.click(sheet.getByRole('button', { name: '저장' }))
    await screen.findByRole('button', { name: /USD 20.50.*−28,536원/ })
  })

  it('원화 금액을 고치면 환율을 역산해 그 금액 그대로 저장한다', async () => {
    replyRate(1392)
    renderApp()
    const sheet = await openSheet()
    await enterUsd(sheet)
    await sheet.findByText('≈ 28,536원')
    await userEvent.click(sheet.getByRole('button', { name: '환율 수정' }))
    const won = sheet.getByRole('textbox', { name: '원화 금액' })
    await userEvent.clear(won)
    await userEvent.type(won, '29000')
    await userEvent.click(sheet.getByRole('button', { name: '저장' }))
    await screen.findByRole('button', { name: /−29,000원/ })
    expect(await db.transactions.toArray()).toMatchObject([
      { amount: 29_000, fx: { originalAmount: 2050, rateSource: 'manual' } },
    ])
  })

  it('오프라인이고 저장된 환율도 없으면 직접 입력하게 한다', async () => {
    renderApp()
    const sheet = await openSheet()
    await enterUsd(sheet)
    await sheet.findByText(/환율을 가져오지 못했어요/)
    await userEvent.click(sheet.getByRole('button', { name: '저장' }))
    expect(sheet.getByRole('alert')).toHaveTextContent(/환율이 없어요/)
    await userEvent.click(sheet.getByRole('button', { name: '환율 수정' }))
    await userEvent.type(sheet.getByRole('textbox', { name: '환율' }), '1400.5')
    expect(sheet.getByText('≈ 28,710원')).toBeInTheDocument()
  })
})

it('반복으로 저장하면 오늘 거래와 규칙이 생기고, 되돌리면 모두 사라진다', async () => {
  renderApp()
  const sheet = await openSheet()
  await userEvent.click(sheet.getByRole('button', { name: '9' }))
  await userEvent.type(sheet.getByRole('textbox', { name: '내용' }), '구독')
  await userEvent.type(sheet.getByRole('textbox', { name: '태그' }), '#집 공용')
  await userEvent.selectOptions(
    sheet.getByRole('combobox', { name: '반복' }),
    '매주',
  )
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  // 다음 주 결제가 예정 목록에 보인다
  await screen.findByRole('region', { name: '다가오는 결제' })
  const [rule] = await db.recurringRules.toArray()
  const [transaction] = await db.transactions.toArray()
  expect(transaction.recurringRuleId).toBe(rule.id)
  expect(transaction.tagIds).toHaveLength(2)
  expect(await db.tags.count()).toBe(2)

  await userEvent.click(screen.getByRole('button', { name: '되돌리기' }))
  await screen.findByText(/아직 적은 내역이 없어요/)
  expect(await db.recurringRules.count()).toBe(0)
  expect(await db.transactions.count()).toBe(0)
})

it('빠른 입력에 추가하면 홈에서 한 번에 적을 수 있다', async () => {
  renderApp()
  const sheet = await openSheet()
  await userEvent.click(sheet.getByRole('button', { name: '9' }))
  await userEvent.type(sheet.getByRole('textbox', { name: '내용' }), '껌')
  await userEvent.click(
    sheet.getByRole('checkbox', { name: '빠른 입력에 추가할게요' }),
  )
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  const chips = await screen.findByRole('list', { name: '빠른 입력' })
  await userEvent.click(within(chips).getByRole('button', { name: /껌 9원/ }))
  await waitFor(async () => expect(await db.transactions.count()).toBe(2))
})

it('예정된 반복을 눌러 그만둘 수 있다', async () => {
  const entity = createEntity()
  await db.recurringRules.add({
    ...entity,
    template: makeTemplate({
      content: '신문',
      amount: 100,
      accountId: cash.id,
    }),
    freq: 'daily',
    interval: 1,
    startDate: today,
    lastGeneratedDate: today,
  })
  renderApp()
  const rows = await screen.findAllByRole('button', { name: /신문/ })
  await userEvent.click(rows[0])
  const sheet = within(
    await screen.findByRole('dialog', { name: '반복 거래 수정' }),
  )
  await userEvent.click(await sheet.findByRole('button', { name: '그만두기' }))
  await waitFor(() =>
    expect(screen.queryByText('다가오는 결제')).not.toBeInTheDocument(),
  )
  expect((await db.recurringRules.get(entity.id))?.deletedAt).toBeGreaterThan(0)
})

it('카드 지출은 할부 개월을 고를 수 있고, 산 날에 전액으로 저장한다', async () => {
  const groups = await db.accountGroups.toArray()
  const cardGroup = groups.find(({ type }) => type === 'card')
  if (!cardGroup) throw new Error('카드 그룹이 있어야 해요')
  await db.accounts.add({
    ...bank,
    ...createEntity(),
    groupId: cardGroup.id,
    name: '현대카드',
    initialBalance: 0,
    settlementDay: 31,
    paymentDay: 12,
  })
  renderApp()
  const sheet = await openSheet()
  // 카드가 아니면 할부 칸이 없다
  expect(sheet.queryByRole('combobox', { name: '할부' })).toBeNull()
  await userEvent.click(
    within(sheet.getByRole('group', { name: '결제수단' })).getByRole('radio', {
      name: '현대카드',
    }),
  )
  for (const name of ['3', '00', '00', '0'])
    await userEvent.click(sheet.getByRole('button', { name }))
  await userEvent.selectOptions(
    sheet.getByRole('combobox', { name: '할부' }),
    '3개월',
  )
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  await waitFor(async () => {
    const [saved] = await db.transactions.toArray()
    expect(saved).toMatchObject({
      amount: 300_000,
      date: today,
      installment: { months: 3 },
    })
  })
  expect(await screen.findByText(/3개월 할부/)).toBeInTheDocument()
})
