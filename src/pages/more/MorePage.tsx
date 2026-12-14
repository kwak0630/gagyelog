import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'
import {
  AppearanceControls,
  LedgerSettings,
  ProfileAvatar,
  ProfileSheet,
} from '@/features/settings'

const LINKS = [
  { to: '/more/categories', label: '분류' },
  { to: '/more/recurring', label: '반복 거래' },
  { to: '/more/favorites', label: '빠른 입력' },
  { to: '/more/backup', label: '백업과 복원' },
  { to: '/more/trash', label: '휴지통' },
]

export function MorePage() {
  const [isProfileOpen, setProfileOpen] = useState(false)
  const name = useLiveQuery(() => db.profiles.get(PROFILE_ID))?.name
  return (
    <>
      <PageHeader title="더보기" />
      <button
        type="button"
        className="flex w-full items-center gap-4 rounded-lg bg-surface p-4 text-left"
        onClick={() => setProfileOpen(true)}
      >
        <ProfileAvatar size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block text-title break-words">
            {name || '이름을 정해 주세요'}
          </span>
          <span className="text-label text-ink-muted">프로필 수정</span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted" />
      </button>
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
        <h2 className="text-title">장부 설정</h2>
        <LedgerSettings />
      </section>
      <section className="space-y-3 rounded-lg bg-surface p-4">
        <h2 className="text-title">화면 설정</h2>
        <AppearanceControls />
      </section>
      <ProfileSheet open={isProfileOpen} onOpenChange={setProfileOpen} />
    </>
  )
}
