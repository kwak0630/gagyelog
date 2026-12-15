import { useLiveQuery } from 'dexie-react-hooks'
import { Avatar } from '@/components/common/Avatar'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'

/** 저장된 프로필. 다른 데이터가 바뀌어도 사진을 다시 읽지 않도록 따로 구독한다. */
interface ProfileAvatarProps {
  size?: 'sm' | 'md' | 'lg'
  ring?: boolean
}

export function ProfileAvatar({ size, ring }: ProfileAvatarProps) {
  const profile = useLiveQuery(() => db.profiles.get(PROFILE_ID))
  return (
    <Avatar
      name={profile?.name}
      image={profile?.avatar}
      size={size}
      ring={ring}
    />
  )
}
