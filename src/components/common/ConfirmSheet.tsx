import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { BottomSheet } from './BottomSheet'

interface ConfirmSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  confirmLabel: string
  /** 끝나면 시트를 닫는다. 실패는 호출한 쪽에서 알린다. */
  onConfirm: () => Promise<void>
  children: ReactNode
}

/** 되돌리기 어려운 일을 하기 전에 한 번 더 묻는다. */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  confirmLabel,
  onConfirm,
  children,
}: ConfirmSheetProps) {
  const [isRunning, setRunning] = useState(false)

  async function confirm() {
    setRunning(true)
    try {
      await onConfirm()
    } finally {
      setRunning(false)
      onOpenChange(false)
    }
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title}>
      <div className="space-y-4">
        {children}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button
            variant="danger"
            disabled={isRunning}
            onClick={() => void confirm()}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
