import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { App } from '@/app/App'

it('앱 이름을 제목으로 보여준다', () => {
  render(<App />)
  expect(
    screen.getByRole('heading', { level: 1, name: '가계log' }),
  ).toBeInTheDocument()
})
