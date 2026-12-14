import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

interface PageHeaderProps {
  title: string
  /** 있으면 뒤로 가기 버튼을 보여준다. */
  backTo?: string
  /** 제목 오른쪽 버튼 */
  children?: ReactNode
}

export function PageHeader({ title, backTo, children }: PageHeaderProps) {
  return (
    <header className="flex min-h-tap items-center justify-between">
      <title>{`${title} · 가계log`}</title>
      <div className="flex items-center">
        {backTo && (
          <Link
            to={backTo}
            aria-label="뒤로"
            className="-ml-3 grid size-tap place-items-center rounded-md"
          >
            <ChevronLeft aria-hidden className="size-6" />
          </Link>
        )}
        <h1 className="text-title-lg">{title}</h1>
      </div>
      {children}
    </header>
  )
}
