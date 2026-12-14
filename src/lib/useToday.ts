import { useEffect, useState } from 'react'
import { toDateString } from '@/domain/date'
import type { DateString } from '@/domain/model'

const getToday = () => toDateString(new Date())

/** 오늘 날짜. 앱을 켜 둔 채 자정이 지나거나 다음 날 다시 열어도 맞춘다. */
export function useToday(): DateString {
  const [today, setToday] = useState(getToday)

  useEffect(() => {
    const update = () => setToday(getToday())
    const timer = setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return today
}
