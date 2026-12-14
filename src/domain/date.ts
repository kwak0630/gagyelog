import { format, parseISO } from 'date-fns'
import type { DateString } from './model'

// 'YYYY-MM-DD'를 new Date()에 넣으면 UTC로 읽혀 하루가 밀릴 수 있다.
// 문자열과 Date는 이 두 함수로만 바꾼다.
export const toDate = (date: DateString): Date => parseISO(date)
export const toDateString = (date: Date): DateString =>
  format(date, 'yyyy-MM-dd')
