import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'
import { ProfileAvatar, ProfileSheet } from '@/features/settings'

const SECTIONS = [
  {
    title: '관리',
    links: [
      { to: '/more/challenges', label: '친구 챌린지' },
      { to: '/more/messages', label: '결제 문자 가져오기' },
      { to: '/more/categories', label: '분류' },
      { to: '/more/recurring', label: '반복 거래' },
      { to: '/more/favorites', label: '빠른 입력' },
      { to: '/more/backup', label: '백업과 복원' },
      { to: '/more/trash', label: '휴지통' },
    ],
  },
  {
    title: '설정',
    links: [
      { to: '/more/ledger', label: '장부 설정' },
      { to: '/more/appearance', label: '화면 설정' },
      { to: '/more/lock', label: '앱 잠금' },
    ],
  },
]

export function MorePage() {
  const [isProfileOpen, setProfileOpen] = useState(false)
  const name = useLiveQuery(() => db.profiles.get(PROFILE_ID))?.name

  return (
    <>
      <PageHeader title="더보기" />
      <button
        type="button"
        className="flex min-h-tap-lg w-full items-center gap-3 rounded-lg bg-surface px-4 py-2 text-left"
        onClick={() => setProfileOpen(true)}
      >
        <ProfileAvatar />
        <span className="min-w-0 flex-1 break-words">
          {name || '닉네임을 정해 주세요'}
        </span>
        <span className="shrink-0 text-label text-ink-muted">프로필 수정</span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted" />
      </button>
      {SECTIONS.map(({ title, links }) => (
        <nav key={title} aria-label={title}>
          <h2 className="mb-2 px-1 text-label text-ink-muted">{title}</h2>
          <ul className="divide-y divide-line rounded-lg bg-surface px-4">
            {links.map(({ to, label }) => (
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
      ))}
      <ProfileSheet open={isProfileOpen} onOpenChange={setProfileOpen} />
    </>
  )
}
