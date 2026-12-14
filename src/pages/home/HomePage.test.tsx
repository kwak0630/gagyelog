import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it } from 'vitest'
import { Toaster } from '@/components/common/Toaster'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { replaceWithSampleData, resetDatabase } from '@/db/sampleData'
import { createSeedData } from '@/db/seed'
import { toDateString } from '@/domain/date'
import { makeTransaction } from '@/domain/testing'
import { HomePage } from './HomePage'

const today = toDateString(new Date())
const [cash] = createSeedData().accounts

async function setBudget(amount: number) {
  await db.budgets.add({
    ...createEntity(),
    period: 'month',
    amount,
    startMonth: '2020-01',
    carryOver: false,
  })
}

function renderHome() {
  render(
    <MemoryRouter>
      <HomePage />
      <Toaster />
    </MemoryRouter>,
  )
}

beforeEach(resetDatabase)

it('처음에는 예산과 내역이 없다고 알려준다', async () => {
  renderHome()
  expect(await screen.findByText('아직 정한 예산이 없어요')).toBeInTheDocument()
  expect(screen.getByText(/아직 적은 내역이 없어요/)).toBeInTheDocument()
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
})

it('거래를 저장하면 새로고침 없이 합계와 목록이 바뀐다', async () => {
  await setBudget(100_000)
  renderHome()
  expect(await screen.findByText('예산 100,000원의 0%')).toBeInTheDocument()

  await db.transactions.add(
    makeTransaction({
      date: today,
      amount: 25_000,
      content: '책',
      accountId: cash.id,
    }),
  )
  expect(await screen.findByText('예산 100,000원의 25%')).toBeInTheDocument()
  const list = screen.getByRole('region', { name: '오늘' })
  expect(within(list).getByRole('listitem')).toHaveTextContent(
    /책.*현금.*지출 −25,000원/,
  )
})

it('예산을 넘으면 넘은 금액을 알려준다', async () => {
  await setBudget(10_000)
  await db.transactions.add(makeTransaction({ date: today, amount: 12_500 }))
  renderHome()
  expect(
    (await screen.findByText('예산을 이만큼 넘었어요')).parentElement,
  ).toHaveTextContent('2,500원')
})

it('예시 데이터를 넣을 수 있고 다시 넣어도 늘어나지 않는다', async () => {
  await replaceWithSampleData(today)
  const count = await db.transactions.count()
  await replaceWithSampleData(today)
  expect(await db.transactions.count()).toBe(count)
  renderHome()
  expect(await screen.findByText('다가오는 결제')).toBeInTheDocument()
})

it('요약 카드에서 예산을 정하고 되돌릴 수 있다', async () => {
  await db.transactions.add(makeTransaction({ date: today, amount: 30_000 }))
  renderHome()
  await userEvent.click(
    await screen.findByRole('button', { name: '예산 정하기' }),
  )
  const sheet = within(await screen.findByRole('dialog', { name: /월 예산/ }))
  await userEvent.type(
    await sheet.findByRole('textbox', { name: '전체' }),
    '300000',
  )
  await userEvent.type(sheet.getByRole('textbox', { name: '식비' }), '400000')
  expect(sheet.getByText(/전체 예산보다 100,000원 많아요/)).toBeInTheDocument()
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  expect(await screen.findByText('예산 300,000원의 10%')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: '되돌리기' }))
  expect(await screen.findByText('아직 정한 예산이 없어요')).toBeInTheDocument()
})
