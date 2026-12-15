import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'
import type { PointColor } from '@/domain/model'
import { useSettingsStore } from '@/stores/settingsStore'
import type { MemberLook } from './challengeApi'
import { makeShareAvatar } from './shareAvatar'

/** 시트에서 고르는 값. 사진은 올릴 때 줄인다. */
export interface LookDraft {
  nickname: string
  color: PointColor
  sharePhoto: boolean
}

/** 처음 값: 닉네임은 프로필 이름, 색은 내 포인트 색, 사진은 있으면 보여 주기 */
export function useDefaultLook(): LookDraft | undefined {
  const pointColor = useSettingsStore((s) => s.appearance.pointColor)
  const profile = useLiveQuery(
    async () => (await db.profiles.get(PROFILE_ID)) ?? null,
  )
  if (profile === undefined) return undefined
  return {
    nickname: profile?.name ?? '',
    color: pointColor,
    sharePhoto: Boolean(profile?.avatar),
  }
}

/** 고른 값을 서버에 올릴 모양으로. 사진을 안 보이기로 했거나 없으면 null */
export async function toMemberLook(
  draft: LookDraft,
  keepAvatar: string | null = null,
): Promise<MemberLook> {
  const nickname = draft.nickname.trim()
  if (!draft.sharePhoto) return { nickname, color: draft.color, avatar: null }
  const photo = (await db.profiles.get(PROFILE_ID))?.avatar
  return {
    nickname,
    color: draft.color,
    avatar: photo ? await makeShareAvatar(photo) : keepAvatar,
  }
}
