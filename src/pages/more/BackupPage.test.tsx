import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import { makeTransaction } from '@/domain/testing'
import { createBackup } from '@/features/backup'
import { toastManager } from '@/lib/toast'

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  toastManager.close()
  await resetDatabase()
})

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

it('백업 파일을 골라 내용을 확인한 뒤 복원한다', async () => {
  await db.transactions.add(makeTransaction({ ...createEntity() }))
  const file = new File([JSON.stringify(await createBackup())], 'a.gagyelog')
  await db.transactions.clear()

  renderApp('/more/backup')
  const input = await screen.findByLabelText('백업 파일')
  await userEvent.upload(input, new File(['사진'], 'a.png'))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    '백업 파일이 아니에요',
  )

  await userEvent.upload(input, file)
  const sheet = within(
    await screen.findByRole('dialog', { name: '장부를 바꿀까요?' }),
  )
  expect(sheet.getByText(/내역 1건이 들어 있어요/)).toBeInTheDocument()
  expect(await db.transactions.count()).toBe(0)
  await userEvent.click(sheet.getByRole('button', { name: '복원하기' }))
  await screen.findByText('장부를 복원했어요.')
  expect(await db.transactions.count()).toBe(1)
})

it('백업한 적이 없으면 홈에서 알리고, 미루면 사라진다', async () => {
  const createdAt = Date.now() - 10 * 24 * 60 * 60 * 1000
  await db.transactions.add(makeTransaction({ createdAt }))
  renderApp('/')
  await userEvent.click(
    await screen.findByRole('button', { name: '일주일 뒤에 다시 알림' }),
  )
  await waitFor(() =>
    expect(screen.queryByRole('region', { name: '백업 알림' })).toBeNull(),
  )
})

it('휴지통에서 내역을 되살리고 비운다', async () => {
  await db.transactions.bulkAdd([
    makeTransaction({ id: '1', content: '책', deletedAt: Date.now() }),
    makeTransaction({ id: '2', content: '빵', deletedAt: Date.now() - 1 }),
  ])
  renderApp('/more/trash')
  await userEvent.click(
    await screen.findByRole('button', { name: '책 되살리기' }),
  )
  await waitFor(() => expect(screen.queryByText('책')).toBeNull())

  await userEvent.click(screen.getByRole('button', { name: '비우기' }))
  const sheet = within(
    await screen.findByRole('dialog', { name: '휴지통을 비울까요?' }),
  )
  await userEvent.click(sheet.getByRole('button', { name: '비우기' }))
  expect(await screen.findByText('휴지통이 비어 있어요.')).toBeInTheDocument()
  expect((await db.transactions.toArray()).map(({ id }) => id)).toEqual(['1'])
})
