import type { SharedCategory } from '@/domain/challenge'
import { toCategoryCss } from '@/lib/categoryColor'

/** 분류별 비율 막대와 이름표. 색만으로 읽지 않도록 이름과 %를 함께 쓴다. */
export function CategoryShareBar({
  categories,
}: {
  categories: readonly SharedCategory[]
}) {
  if (categories.length === 0) {
    return <p className="text-caption text-ink-muted">아직 쓴 돈이 없어요.</p>
  }
  return (
    <div className="space-y-1.5">
      <div
        aria-hidden
        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
      >
        {categories.map(({ name, color, share }) => (
          <span
            key={name}
            style={{ flexGrow: share, background: toCategoryCss(color) }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-caption text-ink-muted">
        {categories.map(({ name, color, share }) => (
          <li key={name} className="flex items-center gap-1">
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ background: toCategoryCss(color) }}
            />
            {name} {Math.round(share / 10)}%
          </li>
        ))}
      </ul>
    </div>
  )
}
