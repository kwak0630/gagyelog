import { createElement, useState } from 'react'
import { BottomSheet } from '@/components/common/BottomSheet'
import { ChoiceGroup } from '@/components/common/ChoiceGroup'
import { Field } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import type { Category } from '@/domain/model'
import { CATEGORY_ICONS, getIcon } from '@/lib/icons'
import { showUndoToast } from '@/lib/toast'
import {
  CategoryError,
  deleteCategory,
  saveCategory,
} from '../lib/categoryRepository'

const COLOR_NAMES = [
  '파랑',
  '주황',
  '초록',
  '노랑',
  '보라',
  '청록',
  '분홍',
  '회색',
]
const COLOR_OPTIONS = COLOR_NAMES.map((label, index) => ({
  value: `cat-${index + 1}`,
  label,
  content: (
    <>
      <span
        aria-hidden
        className="mr-1.5 size-4 rounded-full ring-2 ring-surface"
        style={{ background: `var(--cat-${index + 1})` }}
      />
      {label}
    </>
  ),
}))
const ICON_OPTIONS = CATEGORY_ICONS.map(([value, label]) => ({
  value,
  label,
  content: createElement(getIcon(value), {
    'aria-hidden': true,
    className: 'size-5',
    strokeWidth: 1.8,
  }),
}))

interface CategorySheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: Category['kind']
  /** 없으면 새로 만든다. */
  category?: Category
}

export function CategorySheet({
  open,
  onOpenChange,
  kind,
  category,
}: CategorySheetProps) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={category ? '분류 수정' : '분류 추가'}
    >
      <CategoryForm
        kind={kind}
        category={category}
        onClose={() => onOpenChange(false)}
      />
    </BottomSheet>
  )
}

interface CategoryFormProps {
  kind: Category['kind']
  category?: Category
  onClose: () => void
}

function CategoryForm({ kind, category, onClose }: CategoryFormProps) {
  const [name, setName] = useState(category?.name ?? '')
  const [icon, setIcon] = useState(category?.icon ?? CATEGORY_ICONS[0][0])
  const [color, setColor] = useState(category?.color ?? 'cat-1')
  const [error, setError] = useState('')
  const [isSaving, setSaving] = useState(false)

  async function run(action: () => Promise<void>) {
    if (isSaving) return
    setSaving(true)
    try {
      await action()
      onClose()
    } catch (e) {
      setError(
        e instanceof CategoryError
          ? e.message
          : '저장하지 못했어요. 잠시 뒤 다시 해 주세요.',
      )
      setSaving(false)
    }
  }

  function save() {
    const trimmed = name.trim()
    if (!trimmed) return setError('이름을 적어 주세요.')
    void run(async () => {
      const input = { kind, name: trimmed, icon, color }
      const undo = await saveCategory(input, category?.id)
      showUndoToast(category ? '고쳤어요.' : '분류를 추가했어요.', undo)
    })
  }

  return (
    <div className="space-y-4">
      <div className="border-y border-line">
        <Field label="이름">
          <input
            type="text"
            className="min-h-tap w-full min-w-0 flex-1 bg-transparent"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={12}
            placeholder="예: 반려동물"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
          />
        </Field>
      </div>
      <ChoiceGroup
        legend="아이콘"
        options={ICON_OPTIONS}
        value={icon}
        onChange={setIcon}
      />
      {/* 수입은 차트로 그리지 않아 색이 쓰이지 않는다. */}
      {kind === 'expense' && (
        <ChoiceGroup
          legend="차트 색"
          options={COLOR_OPTIONS}
          value={color}
          onChange={setColor}
        />
      )}
      <div className="sticky -bottom-4 space-y-2 bg-surface pt-2 pb-4">
        <p role="alert" className="text-label text-expense empty:hidden">
          {error}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {category && (
            <Button
              variant="danger"
              disabled={isSaving}
              onClick={() =>
                void run(async () =>
                  showUndoToast(
                    '분류를 지웠어요. 적은 내역은 그대로예요.',
                    await deleteCategory(category.id),
                  ),
                )
              }
            >
              삭제
            </Button>
          )}
          <Button
            className={category ? 'col-span-2' : 'col-span-3'}
            disabled={isSaving}
            onClick={save}
          >
            저장
          </Button>
        </div>
      </div>
    </div>
  )
}
