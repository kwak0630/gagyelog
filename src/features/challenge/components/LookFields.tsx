import { Avatar } from '@/components/common/Avatar'
import { Field } from '@/components/common/FormField'
import { useMyPhoto, type LookDraft } from '../lib/look'

interface LookFieldsProps {
  value: LookDraft
  onChange: (value: LookDraft) => void
}

/** 친구에게 보일 내 모습: 등록한 프로필 사진 + 닉네임 */
export function LookFields({ value, onChange }: LookFieldsProps) {
  const photo = useMyPhoto()
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-3">
        <Avatar
          size="lg"
          name={value.nickname || undefined}
          image={photo ?? undefined}
          tone="muted"
        />
        <Field label="내 닉네임" className="flex-1">
          <input
            type="text"
            className="field-input"
            autoComplete="nickname"
            enterKeyHint="done"
            maxLength={12}
            placeholder="친구에게 보일 이름"
            value={value.nickname}
            onChange={(e) => onChange({ nickname: e.target.value })}
          />
        </Field>
      </div>
      <p className="text-caption text-ink-muted">
        {photo
          ? '더보기 → 프로필 사진이 친구에게 보여요.'
          : '더보기 → 프로필에서 사진을 넣으면 친구에게 사진으로 보여요.'}
      </p>
    </div>
  )
}
