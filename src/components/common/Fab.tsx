import { Plus } from 'lucide-react'

interface FabProps {
  label?: string
  onClick: () => void
}

export function Fab({ label = '내역 추가', onClick }: FabProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-14 min-h-tap min-w-tap place-items-center rounded-full bg-primary text-primary-ink shadow-fab hover:brightness-95 active:brightness-90"
    >
      <Plus aria-hidden className="size-6" />
    </button>
  )
}
