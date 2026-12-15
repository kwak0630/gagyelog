import { Flame, Leaf, PartyPopper, ThumbsUp, Wind } from 'lucide-react'
import { getChallengeStatus } from '@/domain/challenge'
import { cn } from '@/lib/utils'

const BADGES = {
  ok: { text: '여유!', icon: Leaf, tone: 'bg-success/12 text-success' },
  near: { text: '양호!', icon: ThumbsUp, tone: 'bg-warning/14 text-warning' },
  over: { text: '위험!', icon: Flame, tone: 'bg-expense/12 text-expense' },
  success: {
    text: '성공!',
    icon: PartyPopper,
    tone: 'bg-success/12 text-success',
  },
  fail: { text: '아쉬워요', icon: Wind, tone: 'bg-expense/12 text-expense' },
} as const

interface StatusBadgeProps {
  /** 1000 = 100% */
  progress: number
  isEnded: boolean
}

/** 링 색과 같은 상태를 글자·아이콘으로도 알린다(색만으로 구분하지 않게). */
export function StatusBadge({ progress, isEnded }: StatusBadgeProps) {
  const key = isEnded
    ? progress <= 1000
      ? 'success'
      : 'fail'
    : getChallengeStatus(progress)
  const { text, icon: Icon, tone } = BADGES[key]
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-label font-bold',
        tone,
      )}
    >
      <Icon aria-hidden className="size-4" strokeWidth={2.2} />
      {text}
    </span>
  )
}
