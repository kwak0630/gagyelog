import { TransactionRow } from '@/components/common/TransactionRow'
import { getIcon } from '@/lib/icons'
import { useUiStore } from '@/stores/uiStore'
import type { EntryRow } from '../lib/entryRow'

interface EntryRowItemProps {
  row: EntryRow
  /** 아이콘 자리에 날짜를 보여준다. 여러 날의 예정 거래를 모을 때 쓴다. */
  showsDate?: boolean
}

/** 누르면 수정 시트가 열리는 거래 한 줄 */
export function EntryRowItem({ row, showsDate = false }: EntryRowItemProps) {
  const openEntrySheet = useUiStore((state) => state.openEntrySheet)
  const { target } = row
  return (
    <TransactionRow
      icon={
        showsDate ? `${Number(row.date.slice(8))}일` : getIcon(row.iconName)
      }
      title={row.title}
      meta={row.meta}
      kind={row.kind}
      amount={row.amount}
      isEstimated={row.isEstimated}
      isScheduled={row.isScheduled}
      onClick={target ? () => openEntrySheet(target) : undefined}
    />
  )
}
