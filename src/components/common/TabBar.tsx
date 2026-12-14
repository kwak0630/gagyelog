import {
  ChartPie,
  Ellipsis,
  House,
  NotebookText,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS: { path: string; label: string; icon: LucideIcon }[] = [
  { path: '/', label: '홈', icon: House },
  { path: '/ledger', label: '가계부', icon: NotebookText },
  { path: '/stats', label: '통계', icon: ChartPie },
  { path: '/assets', label: '자산', icon: Wallet },
  { path: '/more', label: '더보기', icon: Ellipsis },
]

/** 위치(하단 고정)는 앱 셸이 정한다. */
export function TabBar({ currentPath }: { currentPath: string }) {
  return (
    <nav aria-label="주 메뉴" className="rounded-xl bg-ink p-1 text-bg">
      <ul className="flex">
        {TABS.map(({ path, label, icon: Icon }) => {
          const isActive = path === currentPath
          return (
            <li key={path} className="flex-1">
              {/* 4단계에서 라우터 링크로 바꾼다. */}
              <a
                href={path}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex min-h-tap flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-caption whitespace-nowrap focus-visible:-outline-offset-3 focus-visible:outline-bg',
                  isActive ? 'font-semibold' : 'opacity-60',
                )}
              >
                <Icon aria-hidden className="size-5.5" strokeWidth={1.8} />
                {label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
