import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { loadAppearance } from '@/features/settings/lib/appearance'
import { routes } from './router'

function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

beforeEach(() => {
  // jsdom에는 스크롤 이동이 없다.
  vi.stubGlobal('scrollTo', vi.fn())
})

it.each(['가계부', '통계', '자산', '더보기'])(
  '%s 탭을 누르면 화면, 현재 탭, 문서 제목이 바뀐다',
  async (name) => {
    renderApp()
    await userEvent.click(screen.getByRole('link', { name }))
    expect(
      await screen.findByRole('heading', { level: 1, name: new RegExp(name) }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(
      name,
    )
    expect(document.title).toBe(`${name} · 가계log`)
  },
)

it('어느 탭에서든 FAB로 입력 시트를 연다', async () => {
  renderApp('/stats')
  await userEvent.click(
    await screen.findByRole('button', { name: '내역 추가' }),
  )
  const sheet = await screen.findByRole('dialog', { name: '직접 입력' })
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(sheet).not.toBeInTheDocument())
})

it('더보기에서 바꾼 화면 설정을 적용하고 저장한다', async () => {
  renderApp('/more')
  await userEvent.click(screen.getByRole('link', { name: '화면 설정' }))
  await userEvent.click(await screen.findByRole('radio', { name: '다크' }))
  await userEvent.click(screen.getByRole('radio', { name: '세이지' }))
  expect(document.documentElement).toHaveClass('dark')
  expect(document.documentElement.dataset.pt).toBe('sage')
  expect(loadAppearance()).toMatchObject({ theme: 'dark', pointColor: 'sage' })
})

it('없는 주소는 안내 화면을 보여준다', async () => {
  renderApp('/unknown')
  expect(
    await screen.findByRole('heading', { name: '없는 화면이에요' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '홈으로 가기' })).toBeInTheDocument()
})
