import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { addMonths, format } from 'date-fns'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import { createSeedData } from '@/db/seed'
import { makeTransaction } from '@/domain/testing'
import { useUiStore } from '@/stores/uiStore'

const lastMonth = addMonths(new Date(), -1)
const name = `${format(lastMonth, 'M')}월`
const food = createSeedData().categories[0]

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  useUiStore.setState(useUiStore.getInitialState())
  await resetDatabase()
  const router = createMemoryRouter(routes, { initialEntries: ['/stats'] })
  render(<RouterProvider router={router} />)
})

it('내역이 없어도 열린다', async () => {
  expect(await screen.findByText('아직 쓴 돈이 없어요.')).toBeVisible()
})

it('지난달 막대를 누르고 분류로 들어갔다 오면 고른 달이 그대로다', async () => {
  await db.transactions.add(
    makeTransaction({
      ...createEntity(),
      date: format(lastMonth, 'yyyy-MM-01'),
      content: '김밥',
      amount: 4_000,
      categoryId: food.id,
    }),
  )
  await userEvent.click(
    await screen.findByRole('button', { name: `${name} 지출 4,000원` }),
  )
  expect(
    await screen.findByRole('region', { name: `${name} 지출` }),
  ).toHaveTextContent('4,000원')

  const share = screen.getByRole('region', { name: '분류별 지출' })
  await userEvent.click(within(share).getByRole('link', { name: /식비/ }))
  expect(await screen.findByRole('button', { name: /김밥/ })).toBeVisible()
  expect(screen.getByText(/1건 · 4,000원/)).toBeVisible()

  await userEvent.click(screen.getByRole('link', { name: '뒤로' }))
  expect(
    await screen.findByRole('button', { name: new RegExp(`^${name} 지출`) }),
  ).toHaveAttribute('aria-pressed', 'true')
})
