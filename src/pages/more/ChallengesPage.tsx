import { PageHeader } from '@/components/common/PageHeader'
import { ChallengeList } from '@/features/challenge'

export function ChallengesPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="친구 챌린지" backTo="/more" />
      <ChallengeList />
    </div>
  )
}
