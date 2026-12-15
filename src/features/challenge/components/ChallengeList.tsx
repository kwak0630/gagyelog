import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ProgressRing } from '@/components/common/ProgressRing'
import { Button } from '@/components/ui/button'
import { useToday } from '@/lib/useToday'
import { isChallengeEnabled } from '../lib/challengeApi'
import {
  describeProgress,
  formatGoal,
  formatPeriod,
  isEnded,
} from '../lib/challengeText'
import { useChallenges } from '../lib/useChallenges'
import { CreateChallengeSheet, JoinChallengeSheet } from './ChallengeSheets'

export function ChallengeList() {
  const today = useToday()
  const { data, error, isPending, userId } = useChallenges()
  const [sheet, setSheet] = useState<'create' | 'join'>()

  if (!isChallengeEnabled) {
    return (
      <p className="rounded-lg bg-surface p-4 text-ink-muted">
        친구 챌린지는 아직 준비 중이에요.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => setSheet('create')}>챌린지 만들기</Button>
        <Button variant="secondary" onClick={() => setSheet('join')}>
          초대 코드로 참여
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-surface p-4 text-ink-muted">
          {error.message}
        </p>
      ) : isPending ? (
        <p className="text-label text-ink-muted">불러오는 중이에요.</p>
      ) : data.length === 0 ? (
        <p className="rounded-lg bg-surface p-4 text-ink-muted">
          아직 함께하는 챌린지가 없어요. 만들어서 친구에게 초대 코드를 보내
          보세요.
        </p>
      ) : (
        <ul
          aria-label="내 챌린지"
          className="divide-y divide-line rounded-lg bg-surface px-4"
        >
          {data.map((challenge) => {
            const mine = challenge.members.find((m) => m.userId === userId)
            const ended = isEnded(challenge, today)
            return (
              <li key={challenge.id}>
                <Link
                  to={`/challenges/${challenge.id}`}
                  className="flex min-h-tap-lg items-center gap-3 py-3"
                >
                  <ProgressRing
                    progress={mine?.progress ?? 0}
                    color={mine?.color}
                    size={2.75}
                    label={`내 진행 ${Math.round((mine?.progress ?? 0) / 10)}%`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{challenge.title}</span>
                    <span className="block text-caption text-ink-muted">
                      {formatPeriod(challenge)} · {formatGoal(challenge.goal)} ·{' '}
                      {challenge.members.length}명
                      {mine && ` · ${describeProgress(mine.progress, ended)}`}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 text-ink-muted" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <CreateChallengeSheet
        open={sheet === 'create'}
        onOpenChange={(open) => !open && setSheet(undefined)}
      />
      <JoinChallengeSheet
        open={sheet === 'join'}
        onOpenChange={(open) => !open && setSheet(undefined)}
      />
    </div>
  )
}
