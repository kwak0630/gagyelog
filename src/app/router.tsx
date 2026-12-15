import { createBrowserRouter, redirect, type RouteObject } from 'react-router'
import { AccountPage } from '@/pages/assets/AccountPage'
import { AssetsPage } from '@/pages/assets/AssetsPage'
import { HomePage } from '@/pages/home/HomePage'
import { LedgerPage } from '@/pages/ledger/LedgerPage'
import { SearchPage } from '@/pages/ledger/SearchPage'
import { ChallengeDetailPage } from '@/pages/challenges/ChallengeDetailPage'
import { ChallengesPage } from '@/pages/challenges/ChallengesPage'
import { LockPage } from '@/pages/more/LockPage'
import { MessagesPage } from '@/pages/more/MessagesPage'
import { AppearancePage } from '@/pages/more/AppearancePage'
import { BackupPage } from '@/pages/more/BackupPage'
import { CategoriesPage } from '@/pages/more/CategoriesPage'
import { FavoritesPage } from '@/pages/more/FavoritesPage'
import { LedgerSettingsPage } from '@/pages/more/LedgerSettingsPage'
import { MorePage } from '@/pages/more/MorePage'
import { RecurringPage } from '@/pages/more/RecurringPage'
import { TrashPage } from '@/pages/more/TrashPage'
import { AppLayout } from './AppLayout'
import { ErrorPage } from './ErrorPage'
import { Providers } from './Providers'

// 개발 서버에서만 여는 확인 화면. 빌드 결과에는 들어가지 않는다.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/tokens',
        lazy: async () => ({
          Component: (await import('@/pages/dev/TokensPage')).TokensPage,
        }),
      },
      {
        path: '/dev/components',
        lazy: async () => ({
          Component: (await import('@/pages/dev/ComponentsPage'))
            .ComponentsPage,
        }),
      },
      {
        path: '/dev/data',
        lazy: async () => ({
          Component: (await import('@/pages/dev/SampleDataPage'))
            .SampleDataPage,
        }),
      },
    ]
  : []

export const routes: RouteObject[] = [
  {
    Component: Providers,
    ErrorBoundary: ErrorPage,
    // 개발용 화면을 바로 열 때 잠깐 보일 빈 화면
    HydrateFallback: () => null,
    children: [
      {
        Component: AppLayout,
        children: [
          { path: '/', Component: HomePage },
          { path: '/ledger', Component: LedgerPage },
          { path: '/ledger/search', Component: SearchPage },
          // 차트 라이브러리가 커서 통계를 열 때 받는다.
          {
            path: '/stats',
            lazy: async () => ({
              Component: (await import('@/pages/stats/StatsPage')).StatsPage,
            }),
          },
          {
            path: '/stats/:key',
            lazy: async () => ({
              Component: (await import('@/pages/stats/CategoryPage'))
                .CategoryPage,
            }),
          },
          { path: '/assets', Component: AssetsPage },
          { path: '/assets/:id', Component: AccountPage },
          { path: '/more', Component: MorePage },
          { path: '/more/categories', Component: CategoriesPage },
          { path: '/more/recurring', Component: RecurringPage },
          { path: '/more/favorites', Component: FavoritesPage },
          { path: '/more/backup', Component: BackupPage },
          { path: '/more/trash', Component: TrashPage },
          { path: '/more/ledger', Component: LedgerSettingsPage },
          { path: '/more/appearance', Component: AppearancePage },
          { path: '/more/messages', Component: MessagesPage },
          { path: '/more/lock', Component: LockPage },
          { path: '/challenges', Component: ChallengesPage },
          { path: '/challenges/:id', Component: ChallengeDetailPage },
          // 처음 보낸 초대 글에는 옛 주소가 들어 있다.
          {
            path: '/more/challenges/*',
            loader: ({ params }) =>
              redirect(`/challenges/${params['*'] ?? ''}`),
          },
        ],
      },
      ...devRoutes,
    ],
  },
]

export const createAppRouter = () => createBrowserRouter(routes)
