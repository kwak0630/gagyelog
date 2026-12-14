import { expect, it } from 'vitest'
import { DEFAULT_CROP, getCropRect } from './cropImage'

it('가운데를 정사각형으로 자른다', () => {
  expect(getCropRect(400, 200, DEFAULT_CROP)).toEqual({
    left: 100,
    top: 0,
    size: 200,
  })
})

it('확대하고 끝까지 옮겨도 사진 밖으로 나가지 않는다', () => {
  expect(getCropRect(400, 200, { zoom: 2, x: 100, y: 100 })).toEqual({
    left: 300,
    top: 100,
    size: 100,
  })
})
