import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Outlet } from 'react-router'
import { LockGate } from '@/features/lock'

/** 서버 상태(환율)만 TanStack Query로 다룬다. */
export function Providers() {
  const [queryClient] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <LockGate />
    </QueryClientProvider>
  )
}
