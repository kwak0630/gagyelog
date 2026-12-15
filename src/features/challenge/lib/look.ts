import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'
import type { MemberLook } from './challengeApi'
import { makeShareAvatar } from './shareAvatar'

/** 시트에서 정하는 값. 사진은 더보기 → 프로필의 사진을 그대로 쓴다. */
export interface LookDraft {
  nickname: string
}

/** 더보기 → 프로필에 등록한 사진. 읽는 중이면 undefined, 없으면 null */
export function useMyPhoto(): Blob | null | undefined {
  return useLiveQuery(
    async () => (await db.profiles.get(PROFILE_ID))?.avatar ?? null,
  )
}

/** 처음 값: 닉네임은 프로필 이름 */
export function useDefaultLook(): LookDraft | undefined {
  const profile = useLiveQuery(
    async () => (await db.profiles.get(PROFILE_ID)) ?? null,
  )
  if (profile === undefined) return undefined
  return { nickname: profile?.name ?? '' }
}

/** 등록한 프로필 사진을 친구에게 보일 크기로 줄인다. 없으면 null */
export async function getShareAvatar(): Promise<string | null> {
  const photo = (await db.profiles.get(PROFILE_ID))?.avatar
  return photo ? makeShareAvatar(photo) : null
}

/** 서버에 올릴 모양으로. 사진은 늘 등록한 프로필 사진 */
export async function toMemberLook(draft: LookDraft): Promise<MemberLook> {
  return { nickname: draft.nickname.trim(), avatar: await getShareAvatar() }
}
