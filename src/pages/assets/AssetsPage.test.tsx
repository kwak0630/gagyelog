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
import { makeTransaction } from '@/domain/testing'
import { toastManager } from '@/lib/toast'
import { useUiStore } from '@/stores/uiStore'

const [cash, bank] = createSeedData().accounts

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  useUiStore.setState(useUiStore.getInitialState())
  toastManager.close()
  await resetDatabase()
  const router = createMemoryRouter(routes, { initialEntries: ['/assets'] })
  render(<RouterProvider router={router} />)
})

const findNetWorth = () => screen.findByRole('region', { name: '순자산' })

it('카드를 추가하면 갚을 돈이 부채로 잡히고, 되돌리면 사라진다', async () => {
  await userEvent.click(
    await screen.findByRole('button', { name: '계좌 추가' }),
  )
  const sheet = within(await screen.findByRole('dialog', { name: '계좌 추가' }))
  await userEvent.selectOptions(
    await sheet.findByRole('combobox', { name: '종류' }),
    '카드',
  )
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  expect(sheet.getByRole('alert')).toHaveTextContent('이름을 적어 주세요.')

  await userEvent.type(sheet.getByRole('textbox', { name: '이름' }), '내 카드')
  await userEvent.type(
    sheet.getByRole('textbox', { name: '지금 갚을 돈' }),
    '30000',
  )
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  expect(
    await screen.findByRole('link', { name: /내 카드.*−30,000원/ }),
  ).toBeVisible()
  expect(await findNetWorth()).toHaveTextContent(/−30,000원.*부채 30,000원/)

  await userEvent.click(screen.getByRole('button', { name: '되돌리기' }))
  await waitFor(() =>
    expect(screen.queryByRole('link', { name: /내 카드/ })).toBeNull(),
  )
})

it('계좌에서 잔액을 맞추고, 보정 내역을 눌러 지운다', async () => {
  await userEvent.click(await screen.findByRole('link', { name: /현금/ }))
  await userEvent.click(
    await screen.findByRole('button', { name: '잔액 맞추기' }),
  )
  const sheet = within(
    await screen.findByRole('dialog', { name: '잔액 맞추기' }),
  )
  await userEvent.type(
    sheet.getByRole('textbox', { name: '지금 잔액' }),
    '12000',
  )
  await userEvent.click(sheet.getByRole('button', { name: '맞추기' }))

  const row = await screen.findByRole('button', {
    name: /잔액 보정.*\+12,000원/,
  })
  expect(screen.getByRole('region', { name: '잔액' })).toHaveTextContent(
    '12,000원',
  )
  await userEvent.click(row)
  await userEvent.click(
    await screen.findByRole('button', { name: '잔액 보정 삭제' }),
  )
  expect(await screen.findByText(/적은 내역이 없어요/)).toBeInTheDocument()
})

it('계좌 화면의 카드 대금 버튼은 낼 돈을 채워 이체를 연다', async () => {
  const groups = await db.accountGroups.toArray()
  const card = {
    ...cash,
    ...createEntity(),
    name: '신용카드',
    groupId: groups.find(({ type }) => type === 'card')?.id ?? '',
    settlementDay: 1,
    paymentDay: 1,
    paymentAccountId: bank.id,
  }
  await db.accounts.add(card)
  await db.transactions.add(
    makeTransaction({ date: '2020-01-01', accountId: card.id, amount: 7_000 }),
  )
  await userEvent.click(
    await screen.findByRole('link', { name: /신용카드.*7,000원 결제/ }),
  )
  await userEvent.click(
    await screen.findByRole('button', { name: '카드 대금 냈어요' }),
  )
  const sheet = within(await screen.findByRole('dialog', { name: '직접 입력' }))
  await userEvent.click(await sheet.findByRole('button', { name: '저장' }))
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: '카드 대금 냈어요' }),
    ).toBeNull(),
  )
  expect(
    (await db.transactions.toArray()).find(({ kind }) => kind === 'transfer'),
  ).toMatchObject({
    amount: 7_000,
    date: toDateString(new Date()),
    accountId: bank.id,
    toAccountId: card.id,
  })
})

it('기본 통화가 있는 계좌에서 적으면 그 통화로 시작한다', async () => {
  await db.accounts.update(cash.id, { defaultCurrency: 'USD' })
  await userEvent.click(await screen.findByRole('link', { name: /현금/ }))
  await screen.findByRole('button', { name: '잔액 맞추기' })
  await userEvent.click(screen.getByRole('button', { name: '내역 추가' }))
  const sheet = within(await screen.findByRole('dialog', { name: '직접 입력' }))
  const currency = await sheet.findByRole('combobox', { name: '통화' })
  expect(currency).toHaveValue('USD')
  await userEvent.click(
    within(sheet.getByRole('group', { name: '결제수단' })).getByRole('radio', {
      name: '주거래 통장',
    }),
  )
  expect(currency).toHaveValue('KRW')
})
