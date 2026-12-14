import { useEffect } from 'react'
import type { DateString } from '@/domain/model'
import { showToast } from '@/lib/toast'
import {
  generateDueTransactions,
  refreshRates,
} from './lib/recurringRepository'

/** 앱을 열거나 날짜가 바뀌면 결제일이 된 반복 거래를 적는다. */
export function useRecurringSync(today: DateString) {
  useEffect(() => {
    generateDueTransactions(today)
      .then((count) => {
        if (count > 0) showToast(`반복 거래 ${count}건을 적었어요.`)
        return refreshRates(today)
      })
      .catch(() => showToast('반복 거래를 적지 못했어요.'))
  }, [today])
}
