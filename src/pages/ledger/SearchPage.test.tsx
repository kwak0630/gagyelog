import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { resetDatabase } from '@/db/sampleData'

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  await resetDatabase()
})

function renderSearch() {
  const router = createMemoryRouter(routes, {
    initialEntries: ['/ledger/search'],
  })
  render(<RouterProvider router={router} />)
}

it('지우기 버튼으로 찾을 말을 비우고 입력 칸에 돌아간다', async () => {
  renderSearch()
  const input = await screen.findByRole('searchbox', { name: '찾을 말' })
  expect(screen.queryByRole('button', { name: '지우기' })).toBeNull()
  await userEvent.type(input, '커피')
  await userEvent.click(screen.getByRole('button', { name: '지우기' }))
  expect(input).toHaveValue('')
  expect(input).toHaveFocus()
  expect(screen.queryByRole('button', { name: '지우기' })).toBeNull()
})
