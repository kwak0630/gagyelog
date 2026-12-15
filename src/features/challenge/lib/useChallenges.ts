import { useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO, subDays } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef } from 'react'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'
import {
  calculateSharedProgress,
  type SharedProgress,
} from '@/domain/challenge'
import type { DateString } from '@/domain/model'
import {
  ensureUserId,
  fetchMyChallenges,
  isChallengeEnabled,
  subscribeMembers,
  updateMyAvatar,
  updateMyProgress,
  type Challenge,
} from './challengeApi'
import { getShareAvatar } from './look'

export const CHALLENGES_KEY = ['challenges'] as const

/** 내가 참여한 챌린지들. 친구가 진행률을 바꾸면 실시간으로 다시 읽는다. */
export function useChallenges() {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: CHALLENGES_KEY,
    queryFn: fetchMyChallenges,
    enabled: isChallengeEnabled,
    staleTime: 30_000,
  })
  const userId = useQuery({
    queryKey: ['challenge-user'],
    queryFn: ensureUserId,
    enabled: isChallengeEnabled,
    staleTime: Infinity,
  }).data

  useEffect(() => {
    if (!isChallengeEnabled) return
    return subscribeMembers(() => {
      void queryClient.invalidateQueries({ queryKey: CHALLENGES_KEY })
    })
  }, [queryClient])

  return { ...query, userId }
}

/** 진행 중이거나 어제 끝난(마지막 날 기록을 마저 올리도록) 챌린지 */
export function isSyncing(
  { startDate, endDate }: Challenge,
  today: DateString,
): boolean {
  const yesterday = format(subDays(parseISO(today), 1), 'yyyy-MM-dd')
  return startDate <= today && endDate >= yesterday
}

/** 서버의 jsonb는 키 순서가 바뀌어 오므로 값만 뽑아 비교한다. */
const fingerprint = ({ progress, categories }: SharedProgress) =>
  JSON.stringify([
    progress,
    categories.map((c) => [c.name, c.icon, c.color, c.share]),
  ])

/** 내 장부가 바뀌면 진행 중인 챌린지의 내 진행률을 서버에 올린다. */
export function useChallengeSync(today: DateString) {
  const { data: challenges, userId } = useChallenges()
  const queryClient = useQueryClient()
  const active = useMemo(
    () => (challenges ?? []).filter((challenge) => isSyncing(challenge, today)),
    [challenges, today],
  )
  const from = active.reduce<string | undefined>(
    (min, { startDate }) => (!min || startDate < min ? startDate : min),
    undefined,
  )
  const data = useLiveQuery(async () => {
    if (!from) return undefined
    const [transactions, categories] = await Promise.all([
      db.transactions.where('date').aboveOrEqual(from).toArray(),
      db.categories.toArray(),
    ])
    return { transactions, categories }
  }, [from])

  // 같은 값을 거듭 올리지 않게 마지막으로 올린 값을 기억한다.
  const sent = useRef(new Map<string, string>())
  useEffect(() => {
    if (!data || !userId) return
    for (const challenge of active) {
      const { progress, categories } = calculateSharedProgress(
        data.transactions,
        data.categories,
        {
          startDate: challenge.startDate,
          endDate: challenge.endDate,
          goal: challenge.goal,
        },
      )
      const payload = fingerprint({ progress, categories })
      const mine = challenge.members.find((member) => member.userId === userId)
      const onServer = mine && fingerprint(mine)
      if (
        !mine ||
        payload === onServer ||
        sent.current.get(challenge.id) === payload
      )
        continue
      sent.current.set(challenge.id, payload)
      updateMyProgress(challenge.id, { progress, categories })
        .then(() => queryClient.invalidateQueries({ queryKey: CHALLENGES_KEY }))
        // 오프라인이면 다음에 다시 올린다.
        .catch(() => sent.current.delete(challenge.id))
    }
  }, [active, data, userId, queryClient])

  useAvatarSync(active, userId)
}

/** 더보기 → 프로필 사진을 진행 중인 챌린지에 따라 올린다(바꾸거나 지우면 친구 화면도 바뀐다). */
function useAvatarSync(active: Challenge[], userId: string | undefined) {
  const queryClient = useQueryClient()
  // 사진이 바뀌면 프로필의 updatedAt이 바뀌어 다시 줄인다.
  const version = useLiveQuery(
    async () => (await db.profiles.get(PROFILE_ID))?.updatedAt ?? 0,
  )
  const { data: url } = useQuery({
    queryKey: ['share-avatar', version],
    queryFn: getShareAvatar,
    enabled: version !== undefined && active.length > 0,
    staleTime: Infinity,
  })

  const sent = useRef(new Map<string, string | null>())
  useEffect(() => {
    if (url === undefined || !userId) return
    for (const challenge of active) {
      const mine = challenge.members.find((member) => member.userId === userId)
      if (
        !mine ||
        mine.avatar === url ||
        sent.current.get(challenge.id) === url
      )
        continue
      sent.current.set(challenge.id, url)
      updateMyAvatar(challenge.id, url)
        .then(() => queryClient.invalidateQueries({ queryKey: CHALLENGES_KEY }))
        .catch(() => sent.current.delete(challenge.id))
    }
  }, [active, url, userId, queryClient])
}

/** 오늘 진행 중인 챌린지가 하나라도 있는지(탭바에 챌린지 탭을 보일지) */
export function useHasActiveChallenge(today: DateString): boolean {
  const { data } = useChallenges()
  return (data ?? []).some(
    ({ startDate, endDate }) => startDate <= today && endDate >= today,
  )
}
