import { ProgressRing } from '@/components/common/ProgressRing'
import { getChallengeStatus } from '@/domain/challenge'
import { cn } from '@/lib/utils'

const STATUS_TEXT = {
  ok: { text: '여유!', tone: 'text-success' },
  near: { text: '양호!', tone: 'text-warning' },
  over: { text: '위험!', tone: 'text-expense' },
  success: { text: '성공!', tone: 'text-success' },
  fail: { text: '아쉬워요', tone: 'text-expense' },
} as const

interface StatusRingProps {
  /** 1000 = 100% */
  progress: number
  isEnded: boolean
  /** 스크린 리더가 읽을 이름. 예: "민지" */
  name: string
}

/** 상태 색 링 안에 상태 글자(여유!·양호!·위험!)를 넣는다. 색만으로 구분하지 않게 글자를 함께 둔다. */
export function StatusRing({ progress, isEnded, name }: StatusRingProps) {
  const key = isEnded
    ? progress <= 1000
      ? 'success'
      : 'fail'
    : getChallengeStatus(progress)
  const { text, tone } = STATUS_TEXT[key]
  return (
    <ProgressRing
      progress={progress}
      size={3.5}
      thickness={0.11}
      label={`${name} ${Math.round(progress / 10)}% ${text}`}
    >
      <span
        aria-hidden
        className={cn(
          'font-bold tracking-tight whitespace-nowrap',
          key === 'fail' ? 'text-[0.625rem]' : 'text-label',
          tone,
        )}
      >
        {text}
      </span>
    </ProgressRing>
  )
}
