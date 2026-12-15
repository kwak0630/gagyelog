import type { SupabaseClient } from '@supabase/supabase-js'
import type { SharedCategory, SharedProgress } from '@/domain/challenge'
import type { DateString } from '@/domain/model'

/**
 * 친구 챌린지는 앱에서 유일하게 서버(Supabase)를 쓴다. 금액·가게는 올리지 않고
 * 쓴 비율과 분류 비율만 올린다(supabase/schema.sql). 가입 없이 익명 로그인을 쓴다.
 */
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isChallengeEnabled = Boolean(url && anonKey)

/** 친구에게 보이는 내 모습: 닉네임, 프로필 사진(공유를 고른 경우만) */
export interface MemberLook {
  nickname: string
  /** 작은 JPEG data URL. null이면 사진 없이 이니셜 */
  avatar: string | null
}

export interface ChallengeMember extends MemberLook {
  userId: string
  progress: number
  categories: SharedCategory[]
  updatedAt: string
}

export interface Challenge {
  id: string
  code: string
  title: string
  goal: number
  startDate: DateString
  endDate: DateString
  createdBy: string
  members: ChallengeMember[]
}

export interface NewChallenge {
  title: string
  goal: number
  startDate: DateString
  endDate: DateString
  look: MemberLook
}

let client: Promise<SupabaseClient> | undefined
/** 챌린지를 쓰지 않는 사람은 받지 않도록 라이브러리를 처음 쓸 때 불러온다. */
function getClient(): Promise<SupabaseClient> {
  if (!url || !anonKey)
    return Promise.reject(new Error('챌린지 서버가 아직 준비되지 않았어요.'))
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, anonKey, {
      auth: {
        storageKey: 'gagyelog:supabase',
        persistSession: true,
        autoRefreshToken: true,
      },
    }),
  )
  return client
}

/** 서버가 알려 준 오류(이미 우리말) 또는 연결 문제를 사용자에게 보일 말로 바꾼다. */
function toError(error: { message?: string } | null | undefined): Error {
  const message = error?.message ?? ''
  if (/[가-힣]/.test(message)) return new Error(message)
  if (/fetch|network|Failed/i.test(message))
    return new Error('인터넷 연결을 확인해 주세요.')
  return new Error('잠시 뒤 다시 해 주세요.')
}

/** 이 기기의 익명 사용자 id. 처음이면 익명으로 로그인한다. */
export async function ensureUserId(): Promise<string> {
  const auth = (await getClient()).auth
  const { data } = await auth.getSession()
  if (data.session) return data.session.user.id
  const { data: signedIn, error } = await auth.signInAnonymously()
  if (error || !signedIn.user) throw toError(error)
  return signedIn.user.id
}

interface ChallengeRow {
  id: string
  code: string
  title: string
  goal_amount: number
  start_date: string
  end_date: string
  created_by: string
  challenge_members: {
    user_id: string
    nickname: string
    avatar: string | null
    progress: number
    categories: SharedCategory[]
    updated_at: string
  }[]
}

export async function fetchMyChallenges(): Promise<Challenge[]> {
  await ensureUserId()
  const { data, error } = await (
    await getClient()
  )
    .from('challenges')
    .select(
      'id, code, title, goal_amount, start_date, end_date, created_by, challenge_members(user_id, nickname, avatar, progress, categories, updated_at)',
    )
    .order('start_date', { ascending: false })
  if (error) throw toError(error)
  return (data as ChallengeRow[]).map((row) => ({
    id: row.id,
    code: row.code,
    title: row.title,
    goal: row.goal_amount,
    startDate: row.start_date,
    endDate: row.end_date,
    createdBy: row.created_by,
    members: row.challenge_members.map((member) => ({
      userId: member.user_id,
      nickname: member.nickname,
      avatar: member.avatar,
      progress: member.progress,
      categories: member.categories,
      updatedAt: member.updated_at,
    })),
  }))
}

export async function createChallenge(input: NewChallenge): Promise<string> {
  await ensureUserId()
  const { data, error } = await (
    await getClient()
  ).rpc('create_challenge', {
    p_title: input.title,
    p_goal: input.goal,
    p_start: input.startDate,
    p_end: input.endDate,
    p_nickname: input.look.nickname,
  })
  if (error) throw toError(error)
  await updateMyLook(data as string, input.look)
  return data as string
}

export async function joinChallenge(
  code: string,
  look: MemberLook,
): Promise<string> {
  await ensureUserId()
  const { data, error } = await (
    await getClient()
  ).rpc('join_challenge', {
    p_code: code,
    p_nickname: look.nickname,
  })
  if (error) throw toError(error)
  await updateMyLook(data as string, look)
  return data as string
}

/** 닉네임·사진을 바꾼다. 다른 사람 줄은 서버 정책이 막는다. */
export async function updateMyLook(
  challengeId: string,
  { nickname, avatar }: MemberLook,
): Promise<void> {
  const userId = await ensureUserId()
  const { error } = await (
    await getClient()
  )
    .from('challenge_members')
    .update({ nickname, avatar })
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
  if (error) throw toError(error)
}

export async function leaveChallenge(challengeId: string): Promise<void> {
  const userId = await ensureUserId()
  const { error } = await (
    await getClient()
  )
    .from('challenge_members')
    .delete()
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
  if (error) throw toError(error)
}

export async function updateMyProgress(
  challengeId: string,
  { progress, categories }: SharedProgress,
): Promise<void> {
  const userId = await ensureUserId()
  const { error } = await (
    await getClient()
  )
    .from('challenge_members')
    .update({ progress, categories, updated_at: new Date().toISOString() })
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
  if (error) throw toError(error)
}

/** 등록한 프로필 사진이 바뀌면 따라 올린다. */
export async function updateMyAvatar(
  challengeId: string,
  avatar: string | null,
): Promise<void> {
  const userId = await ensureUserId()
  const { error } = await (
    await getClient()
  )
    .from('challenge_members')
    .update({ avatar })
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
  if (error) throw toError(error)
}

/** 친구의 진행률이 바뀌면 알린다. 돌려준 함수로 그만 듣는다. */
export function subscribeMembers(onChange: () => void): () => void {
  let stop = false
  let unsubscribe = () => {}
  void getClient().then((supabase) => {
    if (stop) return
    const channel = supabase
      .channel('challenge_members')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'challenge_members' },
        onChange,
      )
      .subscribe()
    unsubscribe = () => void supabase.removeChannel(channel)
  })
  return () => {
    stop = true
    unsubscribe()
  }
}
