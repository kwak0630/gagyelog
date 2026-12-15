import { useQueryClient } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BottomSheet } from '@/components/common/BottomSheet'
import { ChoiceGroup } from '@/components/common/ChoiceGroup'
import { Field } from '@/components/common/FormField'
import { MoneyInput } from '@/components/common/MoneyInput'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { PROFILE_ID, SETTINGS_ID } from '@/db/seed'
import { useToday } from '@/lib/useToday'
import { createChallenge, joinChallenge } from '../lib/challengeApi'
import {
  getChallengePeriod,
  PERIOD_OPTIONS,
  type PeriodChoice,
} from '../lib/challengePeriod'
import { CHALLENGES_KEY } from '../lib/useChallenges'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** 닉네임 기본값은 프로필 이름 */
function useDefaultNickname(): string {
  return useLiveQuery(() => db.profiles.get(PROFILE_ID))?.name ?? ''
}

function useSubmit(onDone: (id: string) => void) {
  const [error, setError] = useState('')
  const [isBusy, setBusy] = useState(false)
  const queryClient = useQueryClient()
  async function submit(action: () => Promise<string>) {
    setBusy(true)
    setError('')
    try {
      const id = await action()
      await queryClient.invalidateQueries({ queryKey: CHALLENGES_KEY })
      onDone(id)
    } catch (e) {
      setError(e instanceof Error ? e.message : '잠시 뒤 다시 해 주세요.')
    } finally {
      setBusy(false)
    }
  }
  return { error, setError, isBusy, submit }
}

const NicknameField = ({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) => (
  <Field label="내 닉네임">
    <input
      type="text"
      className="field-input"
      autoComplete="nickname"
      enterKeyHint="done"
      maxLength={12}
      placeholder="친구에게 보일 이름"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </Field>
)

export function CreateChallengeSheet({ open, onOpenChange }: SheetProps) {
  const today = useToday()
  const navigate = useNavigate()
  const weekStart =
    useLiveQuery(() => db.settings.get(SETTINGS_ID))?.weekStart ?? 1
  const defaultNickname = useDefaultNickname()
  const [title, setTitle] = useState('만원의 행복')
  const [period, setPeriod] = useState<PeriodChoice>('thisWeek')
  const [goal, setGoal] = useState(30000)
  const [nickname, setNickname] = useState<string>()
  const name = (nickname ?? defaultNickname).trim()
  const { error, setError, isBusy, submit } = useSubmit((id) => {
    onOpenChange(false)
    void navigate(`/more/challenges/${id}`)
  })

  function save() {
    if (!title.trim()) return setError('이름을 적어 주세요.')
    if (goal < 1000) return setError('목표는 1,000원 이상으로 정해 주세요.')
    if (!name) return setError('친구에게 보일 닉네임을 적어 주세요.')
    void submit(() =>
      createChallenge({
        title: title.trim(),
        goal,
        nickname: name,
        ...getChallengePeriod(period, today, weekStart),
      }),
    )
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="챌린지 만들기">
      <div className="space-y-4">
        <Field label="이름">
          <input
            type="text"
            className="field-input"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={30}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <ChoiceGroup
          legend="기간"
          options={PERIOD_OPTIONS}
          value={period}
          onChange={setPeriod}
        />
        <Field label="목표 금액">
          <MoneyInput value={goal} onChange={setGoal} className="flex-1" />
        </Field>
        <NicknameField
          value={nickname ?? defaultNickname}
          onChange={setNickname}
        />
        <p className="text-caption text-ink-muted">
          친구에게는 쓴 비율과 분류만 보여요. 금액·가게는 서버에 올리지 않아요.
        </p>
        <div className="sticky -bottom-4 space-y-2 bg-surface pt-2 pb-4">
          <p role="alert" className="text-label text-expense empty:hidden">
            {error}
          </p>
          <Button className="w-full" disabled={isBusy} onClick={save}>
            만들고 초대 코드 받기
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}

export function JoinChallengeSheet({ open, onOpenChange }: SheetProps) {
  const navigate = useNavigate()
  const defaultNickname = useDefaultNickname()
  const [code, setCode] = useState('')
  const [nickname, setNickname] = useState<string>()
  const name = (nickname ?? defaultNickname).trim()
  const { error, setError, isBusy, submit } = useSubmit((id) => {
    onOpenChange(false)
    void navigate(`/more/challenges/${id}`)
  })

  function join() {
    if (code.trim().length !== 6)
      return setError('초대 코드 6자리를 적어 주세요.')
    if (!name) return setError('친구에게 보일 닉네임을 적어 주세요.')
    void submit(() => joinChallenge(code, name))
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="초대 코드로 참여"
    >
      <div className="space-y-4">
        <Field label="초대 코드">
          <input
            type="text"
            className="field-input font-num tracking-[0.2em] uppercase"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={6}
            placeholder="K7Q2M9"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
            }
          />
        </Field>
        <NicknameField
          value={nickname ?? defaultNickname}
          onChange={setNickname}
        />
        <div className="sticky -bottom-4 space-y-2 bg-surface pt-2 pb-4">
          <p role="alert" className="text-label text-expense empty:hidden">
            {error}
          </p>
          <Button className="w-full" disabled={isBusy} onClick={join}>
            참여하기
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
