import type { Entity } from '@/domain/model'
import { uuidv7 } from '@/lib/uuid'

const DEVICE_ID_KEY = 'gagyelog:device-id'

let deviceId: string | undefined

function getDeviceId(): string {
  if (deviceId) return deviceId
  try {
    deviceId = localStorage.getItem(DEVICE_ID_KEY) ?? uuidv7()
    localStorage.setItem(DEVICE_ID_KEY, deviceId)
  } catch {
    // 저장소 접근이 막히면 이번 실행 동안만 쓴다.
    deviceId ??= uuidv7()
  }
  return deviceId
}

/** 새 엔터티의 공통 필드. 기본 데이터처럼 id가 정해져 있으면 넘긴다. */
export function createEntity(id?: string): Entity {
  const now = Date.now()
  return {
    id: id ?? uuidv7(now),
    createdAt: now,
    updatedAt: now,
    deviceId: getDeviceId(),
  }
}
