import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { createElement, useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { SegmentedControl } from '@/components/common/SegmentedControl'
import { Button } from '@/components/ui/button'
import type { Category } from '@/domain/model'
import { CategorySheet, getCategories, moveCategory } from '@/features/category'
import { toCategoryCss } from '@/lib/categoryColor'
import { getIcon } from '@/lib/icons'
import { showToast } from '@/lib/toast'

const KINDS = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
] as const
const moveButtonClass =
  'grid size-tap shrink-0 place-items-center rounded-md text-ink-muted disabled:opacity-30'

export function CategoriesPage() {
  const [kind, setKind] = useState<Category['kind']>('expense')
  const [isSheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Category>()
  const categories = useLiveQuery(() => getCategories(kind), [kind])

  function open(category?: Category) {
    setEditing(category)
    setSheetOpen(true)
  }
  const move = (category: Category, step: -1 | 1) =>
    void moveCategory(category, step).catch(() => showToast('옮기지 못했어요.'))

  return (
    <div className="space-y-4">
      <PageHeader title="분류" backTo="/more" />
      <SegmentedControl
        label="종류"
        options={KINDS}
        value={kind}
        onChange={setKind}
      />
      {categories && categories.length > 0 && (
        <ul
          aria-label="분류 목록"
          className="divide-y divide-line rounded-lg bg-surface pr-1 pl-4"
        >
          {categories.map((category, index) => (
            <li key={category.id} className="flex items-center">
              <button
                type="button"
                className="flex min-h-tap-lg min-w-0 flex-1 items-center gap-3 text-left"
                onClick={() => open(category)}
              >
                {kind === 'expense' && (
                  <span
                    aria-hidden
                    className="h-6 w-1.5 shrink-0 rounded-full"
                    style={{ background: toCategoryCss(category.color) }}
                  />
                )}
                {createElement(getIcon(category.icon), {
                  'aria-hidden': true,
                  className: 'size-5 shrink-0',
                  strokeWidth: 1.8,
                })}
                <span className="min-w-0 break-words">{category.name}</span>
              </button>
              <button
                type="button"
                aria-label={`${category.name} 위로`}
                disabled={index === 0}
                className={moveButtonClass}
                onClick={() => move(category, -1)}
              >
                <ArrowUp aria-hidden className="size-5" />
              </button>
              <button
                type="button"
                aria-label={`${category.name} 아래로`}
                disabled={index === categories.length - 1}
                className={moveButtonClass}
                onClick={() => move(category, 1)}
              >
                <ArrowDown aria-hidden className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="ghost"
        className="w-full hover:bg-transparent"
        onClick={() => open()}
      >
        <Plus aria-hidden />
        분류 추가
      </Button>
      <CategorySheet
        open={isSheetOpen}
        onOpenChange={setSheetOpen}
        kind={kind}
        category={editing}
      />
    </div>
  )
}
