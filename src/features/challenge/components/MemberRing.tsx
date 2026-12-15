import { Avatar } from '@/components/common/Avatar'
import { ProgressRing } from '@/components/common/ProgressRing'
import type { MemberLook } from '../lib/challengeApi'

interface MemberRingProps {
  member: MemberLook
  /** 1000 = 100% */
  progress: number
  /** 스크린 리더가 읽을 이름. 예: "민지 82%" */
  label: string
  size?: number
  /** 내 링: 기기에 있는 프로필 사진(서버보다 먼저 보인다) */
  image?: Blob
}

/** 상태 색 링 안에 프로필(사진 또는 이니셜)을 둔다. */
export function MemberRing({
  member,
  progress,
  label,
  size = 3.5,
  image,
}: MemberRingProps) {
  return (
    <ProgressRing
      progress={progress}
      size={size}
      thickness={0.08}
      label={label}
    >
      {/* 링의 이름표가 이미 사람을 읽어 주므로 사진은 읽지 않는다. */}
      <span aria-hidden className="grid size-[80%] place-items-center">
        <Avatar
          name={member.nickname}
          image={image}
          imageUrl={member.avatar ?? undefined}
          tone="muted"
          className="size-full"
        />
      </span>
    </ProgressRing>
  )
}
