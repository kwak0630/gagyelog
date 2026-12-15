import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { createEntity } from '@/db/entity'
import { resetDatabase } from '@/db/sampleData'
import type { Challenge } from '@/features/challenge/lib/challengeApi'

// 서버(Supabase) 대신 가짜를 쓴다. 화면과 올리는 값만 확인한다.
const api = vi.hoisted(() => ({
  challenges: [] as Challenge[],
  createChallenge: vi.fn(() => Promise.resolve('c1')),
  joinChallenge: vi.fn((): Promise<string> =>
    Promise.reject(new Error('초대 코드를 찾지 못했어요.')),
  ),
  updateMyProgress: vi.fn(() => Promise.resolve()),
  updateMyLook: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/features/challenge/lib/challengeApi', () => ({
  isChallengeEnabled: true,
  ensureUserId: () => Promise.resolve('me'),
  fetchMyChallenges: () => Promise.resolve(api.challenges),
  createChallenge: api.createChallenge,
  joinChallenge: api.joinChallenge,
  leaveChallenge: vi.fn(() => Promise.resolve()),
  updateMyProgress: api.updateMyProgress,
  updateMyLook: api.updateMyLook,
  subscribeMembers: () => () => undefined,
}))

const CHALLENGE: Challenge = {
  id: 'c1',
  code: 'K7Q2M9',
  title: '만원의 행복',
  goal: 30000,
  startDate: '2026-12-14',
  endDate: '2026-12-20',
  createdBy: 'me',
  members: [
    {
      userId: 'me',
      nickname: '소형',
      color: 'cobalt',
      avatar: null,
      progress: 0,
      categories: [],
      updatedAt: '',
    },
    {
      userId: 'friend',
      nickname: '민지',
      color: 'sage',
      avatar: null,
      progress: 940,
      categories: [
        { name: '식비', icon: 'utensils', color: 'cat-1', share: 700 },
        { name: '문화', icon: 'ticket', color: 'cat-4', share: 300 },
      ],
      updatedAt: '',
    },
  ],
}

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 16, 12) })
  api.challenges = []
  vi.clearAllMocks()
  await resetDatabase()
})
afterEach(() => vi.useRealTimers())

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

it('챌린지를 만들면 주 시작 요일에 맞춘 이번 주와 목표로 만들고 자세히로 간다', async () => {
  const router = renderApp('/challenges')
  expect(
    await screen.findByText(/아직 함께하는 챌린지가 없어요/),
  ).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: '챌린지 만들기' }))
  const sheet = within(
    await screen.findByRole('dialog', { name: '챌린지 만들기' }),
  )
  await userEvent.type(
    sheet.getByRole('textbox', { name: '내 닉네임' }),
    '소형',
  )
  api.challenges = [CHALLENGE]
  await userEvent.click(
    sheet.getByRole('button', { name: '만들고 초대 코드 받기' }),
  )
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/challenges/c1'),
  )
  const settings = await db.settings.toArray()
  const monday = settings[0]?.weekStart === 0 ? '2026-12-13' : '2026-12-14'
  expect(api.createChallenge).toHaveBeenCalledWith(
    expect.objectContaining({
      title: '만원의 행복',
      goal: 30000,
      look: { nickname: '소형', color: 'mustard', avatar: null },
      startDate: monday,
    }),
  )
})

it('참여에 실패하면 서버가 알려 준 이유를 보여 준다', async () => {
  renderApp('/challenges')
  await userEvent.click(
    await screen.findByRole('button', { name: '초대 코드로 참여' }),
  )
  const sheet = within(
    await screen.findByRole('dialog', { name: '초대 코드로 참여' }),
  )
  await userEvent.type(
    sheet.getByRole('textbox', { name: '초대 코드' }),
    'k7q-2m9',
  )
  expect(sheet.getByRole('textbox', { name: '초대 코드' })).toHaveValue(
    'K7Q2M9',
  )
  await userEvent.type(
    sheet.getByRole('textbox', { name: '내 닉네임' }),
    '민지',
  )
  await userEvent.click(sheet.getByRole('button', { name: '참여하기' }))
  expect(await sheet.findByRole('alert')).toHaveTextContent(
    '초대 코드를 찾지 못했어요.',
  )
  expect(api.joinChallenge).toHaveBeenCalledWith('K7Q2M9', {
    nickname: '민지',
    color: 'mustard',
    avatar: null,
  })
})

it('자세히에는 내 남은 돈과 친구의 비율·분류만 보이고, 내 진행률은 금액 없이 올린다', async () => {
  api.challenges = [CHALLENGE]
  const [account] = await db.accounts.toArray()
  const [category] = await db.categories
    .where('kind')
    .equals('expense')
    .toArray()
  await db.transactions.add({
    ...createEntity(),
    kind: 'expense',
    date: '2026-12-15',
    amount: 12000,
    accountId: account.id,
    categoryId: category.id,
    content: '점심',
    memo: '',
    tagIds: [],
    photoIds: [],
    source: 'manual',
  })
  renderApp('/challenges/c1')

  expect(await screen.findByText('18,000원 남았어요')).toBeInTheDocument()
  const people = within(screen.getByRole('region', { name: '함께하는 사람' }))
  expect(people.getByRole('img', { name: '소형 (나) 40%' })).toBeInTheDocument()
  expect(people.getByRole('img', { name: '민지 94%' })).toBeInTheDocument()
  expect(people.getByText(/거의 다 썼어요/)).toBeInTheDocument()
  expect(people.getByText('식비 70%')).toBeInTheDocument()
  expect(screen.getByText('K7Q2M9')).toBeInTheDocument()

  await waitFor(() =>
    expect(api.updateMyProgress).toHaveBeenCalledWith('c1', {
      progress: 400,
      categories: [
        expect.objectContaining({ name: category.name, share: 1000 }),
      ],
    }),
  )
  expect(JSON.stringify(api.updateMyProgress.mock.calls)).not.toContain('12000')
})

it('홈에 진행 중인 챌린지 링을 나부터 보여 준다', async () => {
  api.challenges = [CHALLENGE]
  renderApp('/')
  const card = within(
    await screen.findByRole('region', { name: '만원의 행복' }),
  )
  const rings = card.getAllByRole('img')
  expect(rings.map((ring) => ring.getAttribute('aria-label'))).toEqual([
    '나 0%',
    '민지 94%',
  ])
  expect(card.getByText(/30,000원|3만원/)).toBeInTheDocument()
})

it('진행 중인 챌린지가 있을 때만 탭바에 챌린지 탭이 생기고, 챌린지에서는 더보기가 켜지지 않는다', async () => {
  renderApp('/')
  await screen.findByRole('heading', { name: '12월' })
  const nav = () => within(screen.getByRole('navigation', { name: '주 메뉴' }))
  expect(nav().queryByRole('link', { name: '챌린지' })).toBeNull()
  expect(nav().getAllByRole('link')).toHaveLength(5)
})

it('챌린지 탭을 누르면 챌린지가 켜지고 더보기는 꺼진다', async () => {
  api.challenges = [CHALLENGE]
  renderApp('/')
  const nav = within(await screen.findByRole('navigation', { name: '주 메뉴' }))
  const tab = await nav.findByRole('link', { name: '챌린지' })
  expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
    '홈',
    '가계부',
    '통계',
    '자산',
    '챌린지',
    '더보기',
  ])
  await userEvent.click(tab)
  expect(tab).toHaveAttribute('aria-current', 'page')
  expect(nav.getByRole('link', { name: '더보기' })).not.toHaveAttribute(
    'aria-current',
  )
})

it('처음 보낸 초대 글의 옛 주소는 새 주소로 옮긴다', async () => {
  const router = renderApp('/more/challenges/c1')
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/challenges/c1'),
  )
})

it('참여할 때 대표 색을 고르고, 참여한 뒤에도 바꿀 수 있다', async () => {
  api.joinChallenge.mockResolvedValueOnce('c1')
  renderApp('/challenges')
  await userEvent.click(
    await screen.findByRole('button', { name: '초대 코드로 참여' }),
  )
  const sheet = within(
    await screen.findByRole('dialog', { name: '초대 코드로 참여' }),
  )
  await userEvent.type(
    sheet.getByRole('textbox', { name: '초대 코드' }),
    'K7Q2M9',
  )
  await userEvent.type(
    sheet.getByRole('textbox', { name: '내 닉네임' }),
    '소형',
  )
  await userEvent.click(sheet.getByRole('radio', { name: '세이지' }))
  api.challenges = [CHALLENGE]
  await userEvent.click(sheet.getByRole('button', { name: '참여하기' }))
  expect(api.joinChallenge).toHaveBeenCalledWith('K7Q2M9', {
    nickname: '소형',
    color: 'sage',
    avatar: null,
  })

  await userEvent.click(await screen.findByRole('button', { name: '바꾸기' }))
  const edit = within(
    await screen.findByRole('dialog', { name: '내 모습 바꾸기' }),
  )
  expect(edit.getByRole('radio', { name: '코발트' })).toBeChecked()
  await userEvent.click(edit.getByRole('radio', { name: '코랄' }))
  await userEvent.click(edit.getByRole('button', { name: '저장' }))
  await waitFor(() =>
    expect(api.updateMyLook).toHaveBeenCalledWith('c1', {
      nickname: '소형',
      color: 'coral',
      avatar: null,
    }),
  )
})
