import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { routes } from '@/app/router'
import { db } from '@/db/db'
import { resetDatabase } from '@/db/sampleData'
import { PROFILE_ID, SETTINGS_ID } from '@/db/seed'
import { useUiStore } from '@/stores/uiStore'

beforeEach(async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  await resetDatabase()
  // 앞 테스트가 열어 둔 입력 시트가 남지 않게 한다.
  useUiStore.setState(useUiStore.getInitialState())
})

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

it('월 시작일과 주 시작 요일을 바꾸면 바로 저장한다', async () => {
  renderApp('/more')
  await userEvent.click(await screen.findByRole('link', { name: '장부 설정' }))
  const select = await screen.findByRole('combobox', { name: '월 시작일' })
  expect(select).toHaveAccessibleDescription(/\/1 ~ /)
  await userEvent.selectOptions(select, '25일')
  await waitFor(() => expect(select).toHaveAccessibleDescription(/\/25 ~ /))
  await userEvent.click(screen.getByRole('radio', { name: '월요일' }))
  await waitFor(async () =>
    expect(await db.settings.get(SETTINGS_ID)).toMatchObject({
      monthStartDay: 25,
      weekStart: 1,
    }),
  )
})

it('이름을 바꾸면 홈의 이니셜도 바뀐다', async () => {
  renderApp('/more')
  await userEvent.click(
    await screen.findByRole('button', { name: /프로필 수정/ }),
  )
  const sheet = within(await screen.findByRole('dialog', { name: '프로필' }))
  await userEvent.type(
    await sheet.findByRole('textbox', { name: '닉네임' }),
    ' 소형 ',
  )
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  await waitFor(async () =>
    expect((await db.profiles.get(PROFILE_ID))?.name).toBe('소형'),
  )
  await userEvent.click(screen.getByRole('link', { name: '홈' }))
  expect(
    await screen.findByRole('img', { name: '소형 프로필' }),
  ).toHaveTextContent('소')
})

it('분류를 만들면 입력 시트에서 고를 수 있다', async () => {
  renderApp('/more/categories')
  await userEvent.click(
    await screen.findByRole('button', { name: '분류 추가' }),
  )
  const sheet = within(await screen.findByRole('dialog', { name: '분류 추가' }))
  await userEvent.type(sheet.getByRole('textbox', { name: '이름' }), '반려동물')
  await userEvent.click(sheet.getByRole('radio', { name: '발자국' }))
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  expect(
    await screen.findByRole('button', { name: '반려동물' }),
  ).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: '내역 추가' }))
  const entry = within(await screen.findByRole('dialog', { name: '직접 입력' }))
  const category = await entry.findByRole('group', { name: '분류' })
  expect(
    within(category).getByRole('radio', { name: '반려동물' }),
  ).toBeInTheDocument()
})

it('분류 색을 색 코드로 정하고, 잘못된 코드는 알려 준다', async () => {
  renderApp('/more/categories')
  await userEvent.click(
    await screen.findByRole('button', { name: '분류 추가' }),
  )
  const sheet = within(await screen.findByRole('dialog', { name: '분류 추가' }))
  await userEvent.type(sheet.getByRole('textbox', { name: '이름' }), '여행')
  const code = sheet.getByRole('textbox', { name: '색 코드' })
  await userEvent.type(code, 'A3B5D')
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  expect(sheet.getByRole('alert')).toHaveTextContent('색 코드는')
  // # 없이 적어도 붙여 주고, 기본 색 선택은 풀린다.
  await userEvent.type(code, 'A')
  expect(code).toHaveValue('#A3B5DA')
  expect(sheet.getByRole('radio', { name: '파랑' })).not.toBeChecked()
  await userEvent.click(sheet.getByRole('button', { name: '저장' }))
  await screen.findByRole('button', { name: '여행' })
  const categories = await db.categories.toArray()
  expect(categories.find((c) => c.name === '여행')?.color).toBe('#a3b5da')
})
