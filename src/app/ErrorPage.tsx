import { isRouteErrorResponse, useRouteError } from 'react-router'
import { buttonVariants } from '@/components/ui/button'

export function ErrorPage() {
  const error = useRouteError()
  const isNotFound = isRouteErrorResponse(error) && error.status === 404
  const title = isNotFound
    ? '없는 화면이에요'
    : '화면을 여는 중 문제가 생겼어요'

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center">
      <title>{`${title} · 가계log`}</title>
      <h1 className="text-title-lg">{title}</h1>
      {/* 오류 상태를 완전히 비우도록 새로 불러온다. */}
      <a href="/" className={buttonVariants()}>
        홈으로 가기
      </a>
    </main>
  )
}
