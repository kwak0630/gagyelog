import { Palette } from 'lucide-react'
import { createElement, useState } from 'react'
import { BottomSheet } from '@/components/common/BottomSheet'
import { ChoiceGroup } from '@/components/common/ChoiceGroup'
import { SwatchGroup } from '@/components/common/SwatchGroup'
import { Field } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import type { Category } from '@/domain/model'
import { CUSTOM_COLOR_PATTERN } from '@/lib/categoryColor'
import { CATEGORY_ICONS, getIcon } from '@/lib/icons'
import { cn } from '@/lib/utils'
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
  color: `var(--cat-${index + 1})`,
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
  /** 색 코드 칸에 적고 있는 글자. 올바른 코드가 되면 color에 반영한다. */
  const [colorCode, setColorCode] = useState(() =>
    CUSTOM_COLOR_PATTERN.test(color) ? color.toUpperCase() : '',
  )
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
    if (colorCode && !CUSTOM_COLOR_PATTERN.test(colorCode)) {
      return setError(
        '색 코드는 #과 숫자·영문 6자리로 적어 주세요. 예: #A3B5DA',
      )
    }
    void run(async () => {
      const input = { kind, name: trimmed, icon, color }
      const undo = await saveCategory(input, category?.id)
      showUndoToast(category ? '고쳤어요.' : '분류를 추가했어요.', undo)
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Field label="이름">
          <input
            type="text"
            className="field-input"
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
        <div className="space-y-3">
          <SwatchGroup
            legend="차트 색"
            options={COLOR_OPTIONS}
            value={color}
            onChange={(next) => {
              setColor(next)
              setColorCode('')
            }}
          />
          <CustomColor
            color={color}
            code={colorCode}
            onPick={(hex) => {
              setColor(hex)
              setColorCode(hex.toUpperCase())
              setError('')
            }}
            onCodeChange={(code) => {
              setColorCode(code)
              setError('')
              if (CUSTOM_COLOR_PATTERN.test(code)) setColor(code.toLowerCase())
            }}
          />
        </div>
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

interface CustomColorProps {
  /** 지금 고른 색. '#rrggbb'면 직접 고른 색이다. */
  color: string
  code: string
  onPick: (hex: string) => void
  onCodeChange: (code: string) => void
}

/** 기본 8색 말고 원하는 색: 색상표에서 고르거나 색 코드를 적는다. 라이트·다크에 같은 색을 쓴다. */
function CustomColor({ color, code, onPick, onCodeChange }: CustomColorProps) {
  const isCustom = CUSTOM_COLOR_PATTERN.test(color)
  return (
    <div className="flex items-center gap-3">
      <label
        className={cn(
          'relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 bg-surface-muted has-focus-visible:focus-ring',
          isCustom
            ? 'border-swatch-border-selected'
            : 'border-swatch-border text-ink-muted',
        )}
        style={isCustom ? { background: color } : undefined}
      >
        {!isCustom && <Palette aria-hidden className="size-5" />}
        {/* 아이폰·안드로이드 모두 기본 색상표가 열린다. */}
        <input
          type="color"
          aria-label="색상표에서 고르기"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          value={isCustom ? color : '#808080'}
          onChange={(e) => onPick(e.target.value)}
        />
      </label>
      <Field label="색 코드" className="min-w-0">
        <input
          type="text"
          className="field-input font-num uppercase"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={7}
          placeholder="#A3B5DA"
          value={code}
          onChange={(e) => {
            const value = e.target.value.trim()
            onCodeChange(value && !value.startsWith('#') ? `#${value}` : value)
          }}
        />
      </Field>
    </div>
  )
}
