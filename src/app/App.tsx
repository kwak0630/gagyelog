import { lazy, Suspense } from 'react'

// 개발 서버에서만 여는 토큰 확인 화면. 빌드 결과에는 들어가지 않는다.
const TokensPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/dev/TokensPage').then((m) => ({ default: m.TokensPage })),
    )
  : null

// 4단계에서 라우터와 앱 셸로 바뀔 임시 화면
export function App() {
  if (TokensPage && location.pathname === '/dev/tokens') {
    return (
      <Suspense>
        <TokensPage />
      </Suspense>
    )
  }
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-2 p-4">
      <h1 className="text-title-lg">가계log</h1>
      <p className="text-ink-muted">화면을 준비하고 있어요.</p>
    </main>
  )
}
