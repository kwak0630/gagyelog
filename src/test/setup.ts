import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

// 테스트가 실제 네트워크에 나가지 않게 한다. 필요한 테스트에서 응답을 정한다.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
})

afterEach(cleanup)
