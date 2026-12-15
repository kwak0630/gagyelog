import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { countRemainingDays } from '@/domain/challenge'
import { useToday } from '@/lib/useToday'
import { isChallengeEnabled } from '../lib/challengeApi'
import { formatGoal } from '../lib/challengeText'
import { useChallenges } from '../lib/useChallenges'
import { useMyPhoto } from '../lib/look'
import { MemberRing } from './MemberRing'

/** 홈에 진행 중인 챌린지를 링으로 보여 준다. 없거나 서버 설정 전이면 아무것도 그리지 않는다. */
export function ChallengeHomeCard() {
  return isChallengeEnabled ? <ActiveChallenges /> : null
}

function ActiveChallenges() {
  const today = useToday()
  const { data, userId } = useChallenges()
  const myPhoto = useMyPhoto() ?? undefined
  const active = (data ?? []).filter(
    (c) => c.startDate <= today && c.endDate >= today,
  )
  if (active.length === 0) return null

  return (
    <>
      {active.map((challenge) => {
        // 나를 맨 앞에 둔다.
        const members = [...challenge.members].sort(
          (a, b) => Number(b.userId === userId) - Number(a.userId === userId),
        )
        return (
          <section
            key={challenge.id}
            aria-label={challenge.title}
            className="rounded-lg bg-surface p-4"
          >
            <Link
              to={`/challenges/${challenge.id}`}
              className="mb-3 flex min-h-tap items-center justify-between gap-3"
            >
              <span className="min-w-0">
                <span className="block truncate text-title">
                  {challenge.title}
                </span>
                <span className="block text-caption text-ink-muted">
                  {formatGoal(challenge.goal)} · {members.length}명 ·{' '}
                  {countRemainingDays(challenge.endDate, today)}일 남음
                </span>
              </span>
              <span className="flex shrink-0 items-center text-label text-ink-muted">
                자세히
                <ChevronRight aria-hidden className="size-4" />
              </span>
            </Link>
            <ul className="flex gap-3 overflow-x-auto">
              {members.map((member) => {
                const name = member.userId === userId ? '나' : member.nickname
                const percent = Math.round(member.progress / 10)
                return (
                  <li
                    key={member.userId}
                    className="flex w-16 shrink-0 flex-col items-center gap-1"
                  >
                    <MemberRing
                      member={member}
                      image={member.userId === userId ? myPhoto : undefined}
                      progress={member.progress}
                      label={`${name} ${percent}%`}
                    />
                    <span aria-hidden className="w-full text-center">
                      <span className="block truncate text-caption text-ink-muted">
                        {name}
                      </span>
                      <span className="block text-label font-semibold tabular-nums">
                        {percent}%
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
