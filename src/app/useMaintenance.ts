import { useEffect } from 'react'
import type { DateString } from '@/domain/model'
import { saveDailySnapshot } from '@/features/backup'
import { purgeExpired } from '@/features/trash'

/** 앱을 열거나 날짜가 바뀌면 휴지통을 정리하고 자동 저장본을 남긴다. */
export function useMaintenance(today: DateString) {
  useEffect(() => {
    // 실패해도 장부를 쓰는 데 지장이 없고 다음에 다시 하므로 알리지 않는다.
    purgeExpired()
      .then(saveDailySnapshot)
      .catch((error: unknown) => console.error(error))
  }, [today])
}
