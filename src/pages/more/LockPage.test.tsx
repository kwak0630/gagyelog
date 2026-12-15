import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { resetDatabase } from '@/db/sampleData'
import { readLockConfig } from '@/features/lock/lib/lockConfig'
import { useLockStore } from '@/features/lock/lib/lockStore'

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  localStorage.clear()
  useLockStore.setState({ status: 'open', hiddenAt: undefined })
  await resetDatabase()
})
afterEach(() => vi.useRealTimers())

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

async function pressPin(scope: ReturnType<typeof within>, pin: string) {
  for (const digit of pin)
    await userEvent.click(scope.getByRole('button', { name: digit }))
}

function setVisibility(state: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: state,
  })
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
}

it('비밀번호를 두 번 눌러 잠금을 켜고, 잠기면 비밀번호로 연다', async () => {
  renderApp('/more/lock')
  await userEvent.click(
    await screen.findByRole('button', { name: '앱 잠금 켜기' }),
  )
  const page = within(screen.getByRole('region', { name: '비밀번호' }))
  await pressPin(page, '1234')
  await pressPin(page, '1243')
  expect(page.getByRole('status')).toHaveTextContent('처음 누른 것과 달라요')
  await pressPin(page, '1234')
  await pressPin(page, '1234')
  expect(await screen.findByText('앱 잠금이 켜져 있어요.')).toBeInTheDocument()
  expect(readLockConfig()).toBeDefined()

  act(() => useLockStore.setState({ status: 'locked' }))
  const lock = within(await screen.findByRole('dialog', { name: '앱 잠금' }))
  await pressPin(lock, '0000')
  expect(lock.getByRole('status')).toHaveTextContent('비밀번호가 달라요. (1/5)')
  await pressPin(lock, '1234')
  expect(screen.queryByRole('dialog', { name: '앱 잠금' })).toBeNull()
})

it('다른 앱에 가면 가리고, 1분 안에 오면 그냥 열고 넘으면 잠근다', async () => {
  const { createLockConfig, writeLockConfig } =
    await import('@/features/lock/lib/lockConfig')
  writeLockConfig(await createLockConfig('1234'))
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 15, 12) })
  renderApp('/')
  await screen.findByRole('heading', { name: '12월' })

  setVisibility('hidden')
  expect(screen.getByRole('dialog', { name: '앱 잠금' })).toHaveTextContent(
    '가계log',
  )
  vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 30))
  setVisibility('visible')
  expect(screen.queryByRole('dialog', { name: '앱 잠금' })).toBeNull()

  setVisibility('hidden')
  vi.setSystemTime(new Date(2026, 11, 15, 12, 5))
  setVisibility('visible')
  expect(screen.getByRole('dialog', { name: '앱 잠금' })).toHaveTextContent(
    '비밀번호를 눌러 주세요',
  )
})
