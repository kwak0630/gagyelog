import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { resetDatabase } from '@/db/sampleData'

// 실제 문자를 받기 전이라 카드사 형식을 본뜬 예시다(parseMessage.test.ts 참고).
const MESSAGES = [
  '[Web발신]\n신한카드(1234)승인 곽*형 12,800원(일시불)12/14 13:20 스타벅스',
  '[Web발신]\n현대카드 M 승인\n곽*형\n45,000원 일시불\n12/15 09:05\n교보문고\n누적842,100원',
  '택배가 도착했어요',
].join('\n\n')

let clipboard = ''
beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 15, 12) })
  clipboard = MESSAGES
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      readText: () => Promise.resolve(clipboard),
      writeText: (text: string) => Promise.resolve(void (clipboard = text)),
    },
  })
  await resetDatabase()
})

it('복사한 결제 문자를 읽어 결제수단을 고르고 한 번에 넣는다', async () => {
  const router = createMemoryRouter(routes, {
    initialEntries: ['/more/messages'],
  })
  render(<RouterProvider router={router} />)
  await userEvent.click(
    await screen.findByRole('button', { name: '복사한 문자 붙여넣기' }),
  )

  const list = await screen.findByRole('region', { name: '읽은 결제' })
  expect(within(list).getByText('스타벅스')).toBeInTheDocument()
  expect(within(list).getByText('교보문고')).toBeInTheDocument()
  expect(within(list).getByText('읽지 못한 글 1건')).toBeInTheDocument()

  // 결제수단 이름에 카드사가 없으면 직접 고른다.
  for (const select of within(list).getAllByRole('combobox', {
    name: '결제수단',
  })) {
    await userEvent.selectOptions(select, '주거래 통장')
  }
  await userEvent.click(within(list).getByRole('button', { name: '2건 넣기' }))

  await screen.findByText('2건 넣었어요.')
  const imported = await db.transactions
    .filter((t) => t.source === 'sms')
    .toArray()
  expect(imported.map(({ content, amount }) => [content, amount])).toEqual(
    expect.arrayContaining([
      ['스타벅스', 12800],
      ['교보문고', 45000],
    ]),
  )
  expect(clipboard).toBe('')

  // 같은 문자를 다시 붙여 넣으면 건너뛴다.
  clipboard = MESSAGES
  await userEvent.click(
    screen.getByRole('button', { name: '복사한 문자 붙여넣기' }),
  )
  expect(await screen.findByText('이미 넣은 문자 2건')).toBeInTheDocument()
  expect(screen.getByText('새로 넣을 결제가 없어요.')).toBeInTheDocument()
})
