import { toDate } from '@/domain/date'
import type { DateString, RecurringRule } from '@/domain/model'

export type RepeatChoice =
  'daily' | 'weekly' | 'monthly' | 'monthEnd' | 'yearly'

export const REPEAT_OPTIONS: { value: RepeatChoice; label: string }[] = [
  { value: 'daily', label: '매일' },
  { value: 'weekly', label: '매주' },
  { value: 'monthly', label: '매월 같은 날' },
  { value: 'monthEnd', label: '매월 말일' },
  { value: 'yearly', label: '매년' },
]

type Schedule = Pick<
  RecurringRule,
  'freq' | 'interval' | 'dayOfMonth' | 'weekday' | 'startDate'
>

export function toSchedule(choice: RepeatChoice, date: DateString): Schedule {
  const base = {
    interval: 1,
    startDate: date,
    dayOfMonth: undefined,
    weekday: undefined,
  }
  switch (choice) {
    case 'daily':
    case 'yearly':
      return { ...base, freq: choice }
    case 'weekly':
      return { ...base, freq: 'weekly', weekday: toDate(date).getDay() }
    case 'monthly':
      return { ...base, freq: 'monthly', dayOfMonth: toDate(date).getDate() }
    case 'monthEnd':
      return { ...base, freq: 'monthly', dayOfMonth: 'last' }
  }
}

export const toRepeatChoice = ({
  freq,
  dayOfMonth,
}: Pick<RecurringRule, 'freq' | 'dayOfMonth'>): RepeatChoice =>
  freq === 'monthly' && dayOfMonth === 'last' ? 'monthEnd' : freq

const WEEKDAYS = '일월화수목금토'

/** 예: 매월 25일, 2주마다 수요일 */
export function describeRepeat(rule: Schedule): string {
  const { freq, interval, startDate } = rule
  const start = toDate(startDate)
  const every = (one: string, unit: string) =>
    interval === 1 ? one : `${interval}${unit}마다`
  switch (freq) {
    case 'daily':
      return every('매일', '일')
    case 'weekly':
      return `${every('매주', '주')} ${WEEKDAYS[rule.weekday ?? start.getDay()]}요일`
    case 'monthly': {
      const day = rule.dayOfMonth ?? start.getDate()
      return `${every('매월', '개월')} ${day === 'last' ? '말일' : `${day}일`}`
    }
    case 'yearly':
      return `${every('매년', '년')} ${start.getMonth() + 1}월 ${start.getDate()}일`
  }
}
