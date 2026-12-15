import { useQueryClient } from '@tanstack/react-query'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Share } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Avatar } from '@/components/common/Avatar'
import { ProgressRing } from '@/components/common/ProgressRing'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import {
  calculateSharedProgress,
  countRemainingDays,
  getChallengeDailyAllowance,
} from '@/domain/challenge'
import { formatMoney } from '@/domain/money'
import { showToast } from '@/lib/toast'
import { useToday } from '@/lib/useToday'
import { leaveChallenge, type Challenge } from '../lib/challengeApi'
import {
  describeProgress,
  formatGoal,
  formatPeriod,
  isEnded,
} from '../lib/challengeText'
import { CHALLENGES_KEY, useChallenges } from '../lib/useChallenges'
import { CategoryShareBar } from './CategoryShareBar'
import { EditLookSheet } from './ChallengeSheets'
import { useMyPhoto } from '../lib/look'
import { StatusRing } from './StatusRing'

export function ChallengeDetail({ id }: { id: string }) {
  const { data, isPending, error, userId } = useChallenges()
  const challenge = data?.find((c) => c.id === id)
  if (error)
    return (
      <p role="alert" className="rounded-lg bg-surface p-4 text-ink-muted">
        {error.message}
      </p>
    )
  if (isPending)
    return <p className="text-label text-ink-muted">불러오는 중이에요.</p>
  if (!challenge)
    return (
      <p className="rounded-lg bg-surface p-4 text-ink-muted">
        챌린지를 찾지 못했어요. 이미 나갔을 수 있어요.
      </p>
    )
  return <Detail challenge={challenge} userId={userId} />
}

function Detail({
  challenge,
  userId,
}: {
  challenge: Challenge
  userId?: string
}) {
  const today = useToday()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [isLeaving, setLeaving] = useState(false)
  const [isEditing, setEditing] = useState(false)
  const me = challenge.members.find((m) => m.userId === userId)
  const myPhoto = useMyPhoto() ?? undefined
  const ended = isEnded(challenge, today)

  // 내 쪽은 서버보다 빠른 내 장부로 바로 계산한다(금액은 나에게만 보인다).
  const mine = useLiveQuery(async () => {
    const [transactions, categories] = await Promise.all([
      db.transactions
        .where('date')
        .between(challenge.startDate, challenge.endDate, true, true)
        .toArray(),
      db.categories.toArray(),
    ])
    return calculateSharedProgress(transactions, categories, challenge)
  }, [challenge.startDate, challenge.endDate, challenge.goal])

  const members = [...challenge.members].sort(
    (a, b) =>
      Number(b.userId === userId) - Number(a.userId === userId) ||
      a.progress - b.progress,
  )
  const progress = mine?.progress ?? 0
  const left = challenge.goal - (mine?.spent ?? 0)
  const daily = getChallengeDailyAllowance(
    challenge.goal,
    mine?.spent ?? 0,
    challenge.endDate,
    today,
  )

  async function share() {
    const text = `가계log에서 "${challenge.title}" 챌린지 같이 해요! 초대 코드: ${challenge.code}\nhttps://gagyelog.vercel.app/challenges`
    try {
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        showToast('초대 글을 복사했어요.')
      }
    } catch {
      // 공유 창을 닫은 경우
    }
  }

  async function leave() {
    if (!isLeaving) return setLeaving(true)
    try {
      await leaveChallenge(challenge.id)
      await queryClient.invalidateQueries({ queryKey: CHALLENGES_KEY })
      showToast('챌린지에서 나왔어요.')
      void navigate('/challenges')
    } catch (e) {
      showToast(e instanceof Error ? e.message : '나가지 못했어요.')
    }
  }

  return (
    <div className="space-y-4">
      <section
        aria-label="내 진행"
        className="flex flex-col items-center gap-3 rounded-lg bg-surface p-5 text-center"
      >
        <div>
          <h2 className="text-title">{challenge.title}</h2>
          <p className="text-caption text-ink-muted">
            {formatPeriod(challenge)} · 목표 {formatGoal(challenge.goal)} 이하
          </p>
        </div>
        <ProgressRing
          progress={progress}
          size={7.5}
          thickness={0.1}
          label={`내 진행 ${Math.round(progress / 10)}%`}
        />
        <div>
          <p className="text-title">
            {ended
              ? describeProgress(progress, true)
              : left >= 0
                ? `${formatMoney(left)}원 남았어요`
                : `${formatMoney(-left)}원 넘었어요`}
          </p>
          {!ended && left > 0 && (
            <p className="text-label text-ink-muted">
              하루에 {formatMoney(daily)}원씩 쓰면 딱 맞아요 ·{' '}
              {countRemainingDays(challenge.endDate, today)}일 남음
            </p>
          )}
        </div>
      </section>

      <section
        aria-label="함께하는 사람"
        className="rounded-lg bg-surface px-4"
      >
        <ul className="divide-y divide-line">
          {members.map((member) => {
            const isMe = member.userId === userId
            const name = isMe ? `${member.nickname} (나)` : member.nickname
            const value = isMe ? progress : member.progress
            return (
              <li key={member.userId} className="space-y-2 py-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    name={member.nickname}
                    image={isMe ? myPhoto : undefined}
                    imageUrl={member.avatar ?? undefined}
                    tone="muted"
                    className="size-12"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1">
                      <span className="truncate font-semibold">{name}</span>
                      {isMe && !ended && (
                        <button
                          type="button"
                          aria-label="내 닉네임 바꾸기"
                          className="grid size-tap shrink-0 place-items-center rounded-full text-ink-muted focus-visible:focus-ring"
                          onClick={() => setEditing(true)}
                        >
                          <Pencil aria-hidden className="size-4" />
                        </button>
                      )}
                    </p>
                    <p className="text-caption text-ink-muted tabular-nums">
                      {Math.round(value / 10)}% 썼어요
                    </p>
                  </div>
                  <StatusRing progress={value} isEnded={ended} name={name} />
                </div>
                <CategoryShareBar
                  categories={
                    isMe ? (mine?.categories ?? []) : member.categories
                  }
                />
              </li>
            )
          })}
        </ul>
      </section>
      <p className="text-center text-caption text-ink-muted">
        친구에게는 쓴 비율과 분류만 보여요. 금액·가게는 보이지 않아요.
      </p>

      {!ended && (
        <section
          aria-label="초대"
          className="space-y-3 rounded-lg bg-surface p-4 text-center"
        >
          <p className="text-caption text-ink-muted">
            이 코드를 친구에게 보내요
          </p>
          <p className="font-num text-title-lg tracking-[0.3em]">
            {challenge.code}
          </p>
          <Button variant="secondary" className="w-full" onClick={share}>
            <Share aria-hidden />
            초대 코드 보내기
          </Button>
        </section>
      )}

      <Button variant="danger" className="w-full" onClick={leave}>
        {isLeaving ? '정말 나갈래요' : '챌린지에서 나가기'}
      </Button>

      {me && (
        <EditLookSheet
          open={isEditing}
          onOpenChange={setEditing}
          challengeId={challenge.id}
          me={me}
        />
      )}
    </div>
  )
}
