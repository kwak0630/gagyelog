import { useLiveQuery } from 'dexie-react-hooks'
import { useId } from 'react'
import { ChoiceGroup } from '@/components/common/ChoiceGroup'
import { db } from '@/db/db'
import { SETTINGS_ID } from '@/db/seed'
import { formatPeriod, getPeriodContaining } from '@/domain/period'
import { showToast } from '@/lib/toast'
import { useToday } from '@/lib/useToday'
import { updateSettings } from '../lib/settingsRepository'

const WEEK_STARTS = [
  { value: '0', label: '일요일' },
  { value: '1', label: '월요일' },
] as const

/** 달과 주를 세는 기준. 예산, 달력, 통계가 모두 따른다. */
export function LedgerSettings() {
  const id = useId()
  const today = useToday()
  const settings = useLiveQuery(() => db.settings.get(SETTINGS_ID))
  if (!settings) return null

  const { monthStartDay, weekStart } = settings
  const period = getPeriodContaining(today, monthStartDay)
  const update = (patch: Parameters<typeof updateSettings>[0]) =>
    void updateSettings(patch).catch(() => showToast('바꾸지 못했어요.'))

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={id} className="mb-2 block text-label text-ink-muted">
          월 시작일
        </label>
        <select
          id={id}
          aria-describedby={`${id}-help`}
          className="min-h-tap w-full rounded-md bg-surface-muted px-3"
          value={monthStartDay}
          onChange={(e) => update({ monthStartDay: Number(e.target.value) })}
        >
          {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
            <option key={day} value={day}>
              {day === 31 ? '말일' : `${day}일`}
            </option>
          ))}
        </select>
        <p
          id={`${id}-help`}
          className="mt-1 text-caption text-ink-muted tabular-nums"
        >
          월급날에 맞추면 좋아요. 지금은 {Number(period.month.slice(5))}월이{' '}
          {formatPeriod(period)}이에요.
        </p>
      </div>
      <ChoiceGroup
        legend="한 주의 시작"
        options={WEEK_STARTS}
        value={weekStart === 1 ? '1' : '0'}
        onChange={(value) => update({ weekStart: value === '1' ? 1 : 0 })}
      />
    </div>
  )
}
