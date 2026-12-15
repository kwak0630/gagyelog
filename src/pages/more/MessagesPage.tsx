import { PageHeader } from '@/components/common/PageHeader'
import { MessageImport, ShortcutGuide } from '@/features/sms-parser'

export function MessagesPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="결제 문자 가져오기" backTo="/" />
      <MessageImport />
      <ShortcutGuide />
    </div>
  )
}
