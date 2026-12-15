import { PageHeader } from '@/components/common/PageHeader'
import { LedgerSettings } from '@/features/settings'

export function LedgerSettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="장부 설정" backTo="/more" />
      <section aria-label="장부 설정" className="rounded-lg bg-surface p-4">
        <LedgerSettings />
      </section>
    </div>
  )
}
