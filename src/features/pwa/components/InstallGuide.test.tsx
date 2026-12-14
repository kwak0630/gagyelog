import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it } from 'vitest'
import { InstallGuide } from './InstallGuide'

const setStandalone = (value: boolean | undefined) =>
  Object.defineProperty(navigator, 'standalone', { value, configurable: true })

afterEach(() => Reflect.deleteProperty(navigator, 'standalone'))

it.each([
  ['아이폰 브라우저', false, 1],
  ['설치한 앱', true, 0],
  ['다른 기기', undefined, 0],
])('%s', (_name, standalone, count) => {
  setStandalone(standalone)
  render(<InstallGuide />, { wrapper: MemoryRouter })
  expect(screen.queryAllByText(/홈 화면에 추가하고/)).toHaveLength(count)
})
