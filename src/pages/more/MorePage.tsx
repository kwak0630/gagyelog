import { PageHeader } from '@/components/common/PageHeader'
import { AppearanceControls } from '@/features/settings'

export function MorePage() {
  return (
    <>
      <PageHeader title="더보기" />
      <section className="space-y-3 rounded-lg bg-surface p-4">
        <h2 className="text-title">화면 설정</h2>
        <AppearanceControls />
      </section>
    </>
  )
}
