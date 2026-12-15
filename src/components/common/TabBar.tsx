import {
  ChartPie,
  Ellipsis,
  House,
  NotebookText,
  Trophy,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'

const TABS: { path: string; label: string; icon: LucideIcon }[] = [
  { path: '/', label: '홈', icon: House },
  { path: '/ledger', label: '가계부', icon: NotebookText },
  { path: '/stats', label: '통계', icon: ChartPie },
  { path: '/assets', label: '자산', icon: Wallet },
  { path: '/more', label: '더보기', icon: Ellipsis },
]

const CHALLENGE_TAB = { path: '/challenges', label: '챌린지', icon: Trophy }

interface TabBarProps {
  /** 친구와 진행 중인 챌린지가 있으면 더보기 앞에 챌린지 탭을 더한다. */
  hasChallenge?: boolean
}

/**
 * 위치(하단 고정)는 앱 셸이 정한다.
 * 흰 면이라 스크롤로 아래를 지나는 흰 카드와 섞이지 않게 그림자 대신 1px 선을 두른다.
 */
export function TabBar({ hasChallenge = false }: TabBarProps) {
  const tabs = hasChallenge ? TABS.toSpliced(-1, 0, CHALLENGE_TAB) : TABS
  return (
    <nav
      aria-label="주 메뉴"
      className="rounded-lg border border-line bg-surface p-1 text-ink"
    >
      <ul className="flex">
        {tabs.map(({ path, label, icon: Icon }) => (
          <li key={path} className="flex-1">
            {/* 현재 탭의 aria-current="page"는 NavLink가 붙인다. */}
            <NavLink
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                cn(
                  'flex min-h-tap flex-col items-center justify-center gap-0.5 rounded-md py-1.5 text-caption whitespace-nowrap focus-visible:-outline-offset-3',
                  isActive ? 'font-semibold' : 'text-ink-muted',
                )
              }
            >
              <Icon aria-hidden className="size-5.5" strokeWidth={1.8} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
