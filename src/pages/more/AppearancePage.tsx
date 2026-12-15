import { PageHeader } from '@/components/common/PageHeader'
import { AppearanceControls } from '@/features/settings'

export function AppearancePage() {
  return (
    <div className="space-y-4">
      <PageHeader title="화면 설정" backTo="/more" />
      <section aria-label="화면 설정" className="rounded-lg bg-surface p-4">
        <AppearanceControls />
      </section>
    </div>
  )
}
