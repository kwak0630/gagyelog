import type { ReactNode } from 'react'
import { getChallengeStatus } from '@/domain/challenge'
import type { PointColor } from '@/domain/model'
import { cn } from '@/lib/utils'

const STATUS_COLOR = {
  ok: 'stroke-success',
  near: 'stroke-warning',
  over: 'stroke-expense',
} as const

interface ProgressRingProps {
  /** 1000 = 100% */
  progress: number
  /** 지름(rem) */
  size?: number
  /** 굵기(지름 대비 비율) */
  thickness?: number
  /** 스크린 리더가 읽을 이름. 예: "민지 62%" */
  label: string
  /** 사람의 대표 색. 없으면 상태(여유·거의·넘음) 색 */
  color?: PointColor
  /** 가운데에 둘 것(프로필 등). 없으면 비율 숫자 */
  children?: ReactNode
  className?: string
}

/**
 * 애플워치 활동 링처럼 목표 대비 쓴 비율을 그린다. 색은 사람의 대표 색이거나 상태 색이다.
 * 색만으로 상태를 알리지 않도록 화면에는 항상 비율·상태 글자를 함께 둔다.
 */
export function ProgressRing({
  progress,
  size = 3.5,
  thickness = 0.13,
  label,
  color,
  children,
  className,
}: ProgressRingProps) {
  const radius = 50 - thickness * 50
  const length = 2 * Math.PI * radius
  const filled = (length * Math.min(progress, 1000)) / 1000
  const percent = Math.round(progress / 10)
  return (
    <div
      role="img"
      aria-label={label}
      className={cn('relative grid shrink-0 place-items-center', className)}
      style={{ width: `${size}rem`, height: `${size}rem` }}
    >
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 -rotate-90"
        aria-hidden
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          className="stroke-line"
          strokeWidth={thickness * 100}
        />
        {progress > 0 && (
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeLinecap="round"
            strokeWidth={thickness * 100}
            strokeDasharray={`${filled} ${length}`}
            style={color ? { stroke: `var(--pt-${color})` } : undefined}
            className={cn(
              !color && STATUS_COLOR[getChallengeStatus(progress)],
              'motion-safe:transition-[stroke-dasharray] motion-safe:duration-500',
            )}
          />
        )}
      </svg>
      {children ?? (
        <span
          aria-hidden
          className="text-label font-semibold tabular-nums"
          style={{ fontSize: `${size * 0.22}rem` }}
        >
          {percent}%
        </span>
      )}
    </div>
  )
}
