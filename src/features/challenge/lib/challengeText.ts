import { getChallengeStatus } from '@/domain/challenge'
import type { DateString } from '@/domain/model'
import type { Challenge } from './challengeApi'

export function describeProgress(progress: number, isEnded: boolean): string {
  if (isEnded) return progress <= 1000 ? '성공했어요' : '목표를 넘었어요'
  return { ok: '여유 있어요', near: '거의 다 썼어요', over: '목표를 넘었어요' }[
    getChallengeStatus(progress)
  ]
}

export const isEnded = ({ endDate }: Challenge, today: DateString) =>
  endDate < today

export function formatGoal(goal: number): string {
  return goal % 10000 === 0
    ? `${goal / 10000}만원`
    : `${goal.toLocaleString('ko-KR')}원`
}

const short = (date: DateString) =>
  `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`
export const formatPeriod = ({ startDate, endDate }: Challenge) =>
  `${short(startDate)} ~ ${short(endDate)}`
