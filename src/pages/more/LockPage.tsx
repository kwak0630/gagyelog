import { PageHeader } from '@/components/common/PageHeader'
import { LockSettings } from '@/features/lock'

export function LockPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="앱 잠금" backTo="/more" />
      <LockSettings />
    </div>
  )
}
