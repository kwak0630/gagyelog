import { format, parseISO } from 'date-fns'
import type { DateString } from './model'

// 'YYYY-MM-DD'를 new Date()에 넣으면 UTC로 읽혀 하루가 밀릴 수 있다.
// 문자열과 Date는 이 두 함수로만 바꾼다.
export const toDate = (date: DateString): Date => parseISO(date)
export const toDateString = (date: Date): DateString =>
  format(date, 'yyyy-MM-dd')

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

/** '12월 14일 월요일'. 오늘과 해가 다르면 앞에 해를 붙인다. */
export function formatDay(date: DateString, today: DateString): string {
  const [year, month, day] = date.split('-').map(Number)
  const label = `${month}월 ${day}일 ${WEEKDAYS[toDate(date).getDay()]}요일`
  if (date === today) return `${label} · 오늘`
  return date.slice(0, 4) === today.slice(0, 4) ? label : `${year}년 ${label}`
}
