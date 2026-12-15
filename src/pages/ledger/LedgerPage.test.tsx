import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { addMonths, format } from 'date-fns'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import { toDateString } from '@/domain/date'
import type { Transaction } from '@/domain/model'
import { makeTransaction } from '@/domain/testing'
import { toastManager } from '@/lib/toast'
import { useUiStore } from '@/stores/uiStore'

const now = new Date()
const today = toDateString(now)
const lastMonth = format(addMonths(now, -1), 'yyyy-MM')

const add = (patch: Partial<Transaction>) =>
  db.transactions.add(
    makeTransaction({ ...createEntity(), date: today, ...patch }),
  )

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  useUiStore.setState(useUiStore.getInitialState())
  toastManager.close()
  await resetDatabase()
  const router = createMemoryRouter(routes, { initialEntries: ['/ledger'] })
  render(<RouterProvider router={router} />)
})

it('오늘을 고른 채 열리고, 지난달 날짜를 눌러 그날 내역을 적는다', async () => {
  await add({ content: '점심', amount: 9_000 })
  await add({ content: '책', amount: 12_000, date: `${lastMonth}-03` })
  expect(await screen.findByRole('button', { name: /점심/ })).toBeVisible()
  expect(screen.getByRole('region', { name: /합계/ })).toHaveTextContent(
    /지출−9,000.*합계−9,000/,
  )

  await userEvent.click(screen.getByRole('button', { name: '이전 달' }))
  await userEvent.click(
    await screen.findByRole('button', { name: / 3일.*지출 12,000원/ }),
  )
  expect(await screen.findByRole('button', { name: /책/ })).toBeVisible()

  await userEvent.click(screen.getByRole('button', { name: '3일에 내역 추가' }))
  const sheet = within(await screen.findByRole('dialog', { name: '직접 입력' }))
  await userEvent.click(
    await sheet.findByRole('button', { name: '금액 키패드 열기' }),
  )
  await userEvent.click(await sheet.findByRole('button', { name: '7' }))
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  await waitFor(async () =>
    expect(
      await db.transactions.where('date').equals(`${lastMonth}-03`).count(),
    ).toBe(2),
  )

  await userEvent.click(screen.getByRole('button', { name: '이번 달' }))
  expect(await screen.findByRole('button', { name: /점심/ })).toBeVisible()
})

it('목록으로 바꿔 보고, 다른 탭에 다녀와도 그대로다', async () => {
  await add({ content: '점심', amount: 9_000 })
  await userEvent.click(await screen.findByRole('radio', { name: '목록' }))
  expect(
    await screen.findByRole('region', { name: /· 오늘/ }),
  ).toHaveTextContent(/−9,000원.*점심/)
  await userEvent.click(screen.getByRole('link', { name: '통계' }))
  await userEvent.click(screen.getByRole('link', { name: '가계부' }))
  expect(await screen.findByRole('radio', { name: '목록' })).toBeChecked()
})

it('다른 달의 내역도 태그로 찾는다', async () => {
  const tag = { ...createEntity(), name: '여행' }
  await db.tags.add(tag)
  await add({ content: '숙소', date: `${lastMonth}-03`, tagIds: [tag.id] })
  await add({ content: '점심' })
  await userEvent.click(await screen.findByRole('link', { name: '내역 찾기' }))
  await userEvent.type(
    await screen.findByRole('searchbox', { name: '찾을 말' }),
    '#여행',
  )
  expect(await screen.findByText('1건')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /숙소.*#여행/ })).toBeVisible()
})
