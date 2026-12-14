import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  /** 제목 오른쪽 버튼 */
  children?: ReactNode
}

export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="flex min-h-tap items-center justify-between">
      <title>{`${title} · 가계log`}</title>
      <h1 className="text-title-lg">{title}</h1>
      {children}
    </header>
  )
}
