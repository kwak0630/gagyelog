import { Plus } from 'lucide-react'

export function Fab({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="내역 추가"
      onClick={onClick}
      className="grid size-14 min-h-tap min-w-tap place-items-center rounded-full bg-primary text-primary-ink shadow-fab hover:brightness-95 active:brightness-90"
    >
      <Plus aria-hidden className="size-6" />
    </button>
  )
}
