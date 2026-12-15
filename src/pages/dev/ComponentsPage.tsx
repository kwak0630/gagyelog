import { Coffee, Landmark, Music, TrainFront, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { BottomSheet } from '@/components/common/BottomSheet'
import { Fab } from '@/components/common/Fab'
import { SegmentedControl } from '@/components/common/SegmentedControl'
import { SummaryCard } from '@/components/common/SummaryCard'
import { TabBar } from '@/components/common/TabBar'
import { Toaster } from '@/components/common/Toaster'
import {
  TransactionList,
  TransactionRow,
} from '@/components/common/TransactionRow'
import { Button } from '@/components/ui/button'
import { showToast, showUndoToast } from '@/lib/toast'
import { AppearanceControls } from '@/features/settings'

const KIND_OPTIONS = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
  { value: 'transfer', label: '이체' },
] as const

const SAMPLE_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%238da'/%3E%3Ccircle cx='4' cy='3' r='1.5'/%3E%3Ccircle cx='4' cy='8' r='3'/%3E%3C/svg%3E"

export function ComponentsPage() {
  const [kind, setKind] =
    useState<(typeof KIND_OPTIONS)[number]['value']>('expense')
  const [isSheetOpen, setSheetOpen] = useState(false)
  const openSheet = () => setSheetOpen(true)

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-title-lg">공통 컴포넌트</h1>

      <details className="rounded-lg bg-surface p-4">
        <summary className="min-h-tap content-center text-title">
          화면 설정
        </summary>
        <AppearanceControls />
      </details>

      <SummaryCard
        label="이번 달 지출"
        amount={1234560}
        progress={{ label: '예산 사용', percent: 62 }}
        meta={['예산 2,000,000원의 62%', '11일 남았어요']}
      />

      <SegmentedControl
        label="거래 종류"
        options={KIND_OPTIONS}
        value={kind}
        onChange={setKind}
      />

      <TransactionList label="12월 14일 월요일">
        <TransactionRow
          icon={Coffee}
          title="이름이 아주 길어서 한 줄에 다 들어가지 않는 동네 커피 가게"
          meta={['식비', '오후 2:10', '체크카드']}
          kind="expense"
          amount={5800}
          onClick={openSheet}
        />
        <TransactionRow
          icon={Landmark}
          title="월급"
          meta={['급여', '주거래 통장']}
          kind="income"
          amount={2500000}
          onClick={openSheet}
        />
        <TransactionRow
          icon={TrainFront}
          title="생활비 통장으로"
          meta={['이체']}
          kind="transfer"
          amount={300000}
        />
        <TransactionRow
          icon={Undo2}
          title="환불"
          meta={['쇼핑', '신용카드']}
          kind="expense"
          amount={-32000}
        />
        <TransactionRow
          icon={Music}
          title="음악 구독"
          meta={['구독', 'USD 13.49']}
          kind="expense"
          amount={18778}
          isEstimated
          isScheduled
        />
      </TransactionList>

      <section aria-label="버튼" className="rounded-lg bg-surface p-4">
        <div className="flex flex-wrap gap-3">
          <Button onClick={openSheet}>저장</Button>
          <Button variant="secondary">하나 더</Button>
          <Button variant="ghost">더 보기</Button>
          <Button variant="danger">삭제</Button>
          <Button disabled>저장</Button>
        </div>
      </section>

      <section aria-label="토스트" className="rounded-lg bg-surface p-4">
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => showToast('백업 파일을 만들었어요.')}
          >
            알림
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              showUndoToast('저장했어요.', () => Promise.resolve())
            }
          >
            되돌리기 알림
          </Button>
        </div>
      </section>

      <section
        aria-label="아바타"
        className="flex flex-wrap items-center gap-4"
      >
        <Avatar size="sm" name="소형" />
        <Avatar name="소형" />
        <Avatar size="lg" name="소형" />
        <Avatar imageUrl={SAMPLE_IMAGE} name="소형" />
        <Avatar />
      </section>

      <div className="flex justify-end">
        <Fab onClick={openSheet} />
      </div>
      <TabBar />
      <p className="text-caption text-ink-muted">
        친구와 챌린지를 하고 있을 때
      </p>
      <TabBar hasChallenge />

      <Toaster />
      <BottomSheet
        open={isSheetOpen}
        onOpenChange={setSheetOpen}
        title="직접 입력"
      >
        <div className="space-y-4">
          <SegmentedControl
            label="거래 종류"
            options={KIND_OPTIONS}
            value={kind}
            onChange={setKind}
          />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary">하나 더</Button>
            <Button onClick={() => setSheetOpen(false)}>저장</Button>
          </div>
        </div>
      </BottomSheet>
    </main>
  )
}
