import { expect, it } from 'vitest'
import { createDraft } from './entryDraft'
import { keepDraft, takeKeptDraft } from './draftMemory'

const empty = createDraft('2026-12-15', '12:00', 'cash')

it('적은 것이 있을 때만 남기고, 빈 초안을 넘기면 지운다', () => {
  keepDraft(empty)
  expect(takeKeptDraft()).toBeUndefined()
  keepDraft({ ...empty, content: '점심' })
  expect(takeKeptDraft()?.content).toBe('점심')
  keepDraft(undefined)
  expect(takeKeptDraft()).toBeUndefined()
})
