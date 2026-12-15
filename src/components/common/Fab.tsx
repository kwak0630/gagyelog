import { Plus } from 'lucide-react'

import { cn } from '@/lib/utils'

interface FabProps {
  label?: string
  /** 스크롤하는 동안 숨긴다. 키보드로 오면 다시 보인다. */
  isHidden?: boolean
  onClick: () => void
}

export function Fab({ label = '내역 추가', isHidden, onClick }: FabProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'grid size-14 min-h-tap min-w-tap place-items-center rounded-full bg-primary text-primary-ink shadow-fab hover:brightness-95 active:brightness-90 motion-safe:transition-[translate,opacity] motion-safe:duration-200',
        isHidden &&
          'pointer-events-none translate-y-6 opacity-0 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100',
      )}
    >
      <Plus aria-hidden className="size-6" />
    </button>
  )
}
