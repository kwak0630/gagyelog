import { expect, it } from 'vitest'
import { cn } from '@/lib/utils'

it('글자 크기 토큰과 글자색을 함께 유지한다', () => {
  expect(cn('text-label', 'text-ink')).toBe('text-label text-ink')
  expect(cn('text-amount-hero text-expense')).toBe(
    'text-amount-hero text-expense',
  )
})

it('같은 종류의 토큰은 나중 것만 남긴다', () => {
  expect(cn('text-label text-ink', 'text-body text-expense')).toBe(
    'text-body text-expense',
  )
  expect(cn('min-h-tap', 'min-h-tap-lg')).toBe('min-h-tap-lg')
  expect(cn('shadow-fab', 'shadow-sheet')).toBe('shadow-sheet')
  expect(cn('font-sans', 'font-num')).toBe('font-num')
})
