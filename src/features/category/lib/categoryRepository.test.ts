import { beforeEach, expect, it } from 'vitest'
import { resetDatabase } from '@/db/sampleData'
import {
  deleteCategory,
  getCategories,
  moveCategory,
  saveCategory,
} from './categoryRepository'

const pet = {
  kind: 'expense',
  name: '반려동물',
  icon: 'paw-print',
  color: 'cat-2',
} as const

beforeEach(resetDatabase)

const getNames = async () => (await getCategories('expense')).map((c) => c.name)

it('새 분류는 맨 뒤에 더하고, 같은 이름은 막는다', async () => {
  await saveCategory(pet)
  expect((await getNames()).at(-1)).toBe('반려동물')
  await expect(saveCategory(pet)).rejects.toThrow('같은 이름')
  // 수입에는 같은 이름을 쓸 수 있다
  await saveCategory({ ...pet, kind: 'income' })
})

it('지운 분류의 이름은 다시 쓸 수 있다', async () => {
  const [food] = await getCategories('expense')
  await deleteCategory(food.id)
  await saveCategory({ ...pet, name: food.name })
  expect((await getNames()).at(-1)).toBe(food.name)
})

it('순서를 바꾸고, 끝에서는 그대로 둔다', async () => {
  const [food] = await getCategories('expense')
  await moveCategory(food, -1)
  expect((await getNames())[0]).toBe('식비')
  await moveCategory(food, 1)
  expect((await getNames()).slice(0, 2)).toEqual(['교통', '식비'])
})

it('직접 고른 색 코드를 저장한다', async () => {
  await saveCategory({ ...pet, color: '#a3b5da' })
  const saved = (await getCategories('expense')).at(-1)
  expect(saved?.color).toBe('#a3b5da')
})
