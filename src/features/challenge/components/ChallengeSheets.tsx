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
import { SETTINGS_ID } from '@/db/seed'
import { useToday } from '@/lib/useToday'
import {
  createChallenge,
  joinChallenge,
  updateMyLook,
  type ChallengeMember,
} from '../lib/challengeApi'
import {
  getChallengePeriod,
  PERIOD_OPTIONS,
  type PeriodChoice,
} from '../lib/challengePeriod'
import { CHALLENGES_KEY } from '../lib/useChallenges'
import { toMemberLook, useDefaultLook, type LookDraft } from '../lib/look'
import { LookFields } from './LookFields'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function useLook() {
  const initial = useDefaultLook()
  const [draft, setDraft] = useState<LookDraft>()
  return [draft ?? initial, setDraft] as const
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

export function CreateChallengeSheet({ open, onOpenChange }: SheetProps) {
  const today = useToday()
  const navigate = useNavigate()
  const weekStart =
    useLiveQuery(() => db.settings.get(SETTINGS_ID))?.weekStart ?? 1
  const [look, setLook] = useLook()
  const [title, setTitle] = useState('만원의 행복')
  const [period, setPeriod] = useState<PeriodChoice>('thisWeek')
  const [goal, setGoal] = useState(30000)
  const { error, setError, isBusy, submit } = useSubmit((id) => {
    onOpenChange(false)
    void navigate(`/challenges/${id}`)
  })

  function save() {
    if (!title.trim()) return setError('이름을 적어 주세요.')
    if (goal < 1000) return setError('목표는 1,000원 이상으로 정해 주세요.')
    if (!look?.nickname.trim())
      return setError('친구에게 보일 닉네임을 적어 주세요.')
    void submit(async () =>
      createChallenge({
        title: title.trim(),
        goal,
        look: await toMemberLook(look),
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
        {look && <LookFields value={look} onChange={setLook} />}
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
  const [look, setLook] = useLook()
  const [code, setCode] = useState('')
  const { error, setError, isBusy, submit } = useSubmit((id) => {
    onOpenChange(false)
    void navigate(`/challenges/${id}`)
  })

  function join() {
    if (code.trim().length !== 6)
      return setError('초대 코드 6자리를 적어 주세요.')
    if (!look?.nickname.trim())
      return setError('친구에게 보일 닉네임을 적어 주세요.')
    void submit(async () => joinChallenge(code, await toMemberLook(look)))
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
        {look && <LookFields value={look} onChange={setLook} />}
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

interface EditLookSheetProps extends SheetProps {
  challengeId: string
  me: ChallengeMember
}

/** 참여한 뒤 내 닉네임·대표 색·사진 바꾸기 */
export function EditLookSheet({
  open,
  onOpenChange,
  challengeId,
  me,
}: EditLookSheetProps) {
  const [draft, setDraft] = useState<LookDraft>()
  const look = draft ?? {
    nickname: me.nickname,
    color: me.color,
    sharePhoto: me.avatar !== null,
  }
  const { error, setError, isBusy, submit } = useSubmit(() => {
    setDraft(undefined)
    onOpenChange(false)
  })

  function save() {
    if (!look.nickname.trim())
      return setError('친구에게 보일 닉네임을 적어 주세요.')
    void submit(async () => {
      await updateMyLook(challengeId, await toMemberLook(look, me.avatar))
      return challengeId
    })
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="내 모습 바꾸기">
      <div className="space-y-4">
        <LookFields value={look} onChange={setDraft} />
        <div className="sticky -bottom-4 space-y-2 bg-surface pt-2 pb-4">
          <p role="alert" className="text-label text-expense empty:hidden">
            {error}
          </p>
          <Button className="w-full" disabled={isBusy} onClick={save}>
            저장
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
