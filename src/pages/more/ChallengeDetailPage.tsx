import { useParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { ChallengeDetail } from '@/features/challenge'

export function ChallengeDetailPage() {
  const { id = '' } = useParams()
  return (
    <div className="space-y-4">
      <PageHeader title="챌린지" backTo="/more/challenges" />
      <ChallengeDetail id={id} />
    </div>
  )
}
