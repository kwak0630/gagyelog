import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import { createSeedData } from '@/db/seed'
import { toDateString } from '@/domain/date'
import type { Transaction } from '@/domain/model'
import { makeTransaction } from '@/domain/testing'
import { toastManager } from '@/lib/toast'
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
  return within(sheet)
}

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  // 스토어는 테스트 사이에 이어지므로 처음 상태로 되돌린다.
  useUiStore.setState(useUiStore.getInitialState())
  toastManager.close()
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
  await userEvent.selectOptions(
    sheet.getByRole('combobox', { name: '분류' }),
    '식비',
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
  await userEvent.selectOptions(
    sheet.getByRole('combobox', { name: '결제수단' }),
    cash.id,
  )
  await userEvent.type(sheet.getByRole('textbox', { name: '내용' }), '지하')
  await userEvent.click(sheet.getByRole('button', { name: '지하철' }))
  expect(sheet.getByRole('textbox', { name: '내용' })).toHaveValue('지하철')
  expect(sheet.getByRole('combobox', { name: '분류' })).toHaveValue(food.id)
  expect(sheet.getByRole('combobox', { name: '결제수단' })).toHaveValue(bank.id)
})

it('홈의 내역을 눌러 고치고, 되돌리면 원래대로 돌아온다', async () => {
  const { id } = await addTransaction({ content: '커피', amount: 4_500 })
  renderApp()
  await userEvent.click(await screen.findByRole('button', { name: /커피/ }))
  const sheet = within(await screen.findByRole('dialog', { name: '내역 수정' }))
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
