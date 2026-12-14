import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { replaceWithSampleData, resetDatabase } from '@/db/sampleData'
import { useToday } from '@/lib/useToday'

export function SampleDataPage() {
  const today = useToday()
  const [message, setMessage] = useState('')

  async function run(question: string, action: () => Promise<void>) {
    if (!confirm(question)) return
    try {
      await action()
      setMessage('바꿨어요.')
    } catch (error) {
      setMessage(`실패했어요: ${String(error)}`)
    }
  }

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <PageHeader title="예시 데이터" />
      <p className="text-ink-muted">
        이 브라우저의 개발용 데이터만 바뀌어요. 지금 있는 거래, 계좌, 반복,
        예산은 지워져요.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() =>
            run('지금 데이터를 지우고 예시 데이터로 바꿀까요?', () =>
              replaceWithSampleData(today),
            )
          }
        >
          예시 데이터로 바꾸기
        </Button>
        <Button
          variant="danger"
          onClick={() =>
            run('모두 지우고 처음 상태로 되돌릴까요?', resetDatabase)
          }
        >
          모두 지우기
        </Button>
      </div>
      <p role="status">{message}</p>
      <Link to="/" className="text-primary-text underline">
        홈으로 가기
      </Link>
    </main>
  )
}
