import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { AppearanceControls } from '@/features/settings'

const LINKS = [
  { to: '/more/recurring', label: '반복 거래' },
  { to: '/more/favorites', label: '빠른 입력' },
  { to: '/more/backup', label: '백업과 복원' },
  { to: '/more/trash', label: '휴지통' },
]

export function MorePage() {
  return (
    <>
      <PageHeader title="더보기" />
      <nav aria-label="관리" className="rounded-lg bg-surface px-4">
        <ul className="divide-y divide-line">
          {LINKS.map(({ to, label }) => (
            <li key={to}>
              <Link
                to={to}
                className="flex min-h-tap-lg items-center justify-between"
              >
                {label}
                <ChevronRight aria-hidden className="size-5 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <section className="space-y-3 rounded-lg bg-surface p-4">
        <h2 className="text-title">화면 설정</h2>
        <AppearanceControls />
      </section>
    </>
  )
}
