import { useLiveQuery } from 'dexie-react-hooks'
import { Avatar } from '@/components/common/Avatar'
import { CheckField, Field } from '@/components/common/FormField'
import { SwatchGroup } from '@/components/common/SwatchGroup'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'
import { POINT_COLORS } from '@/domain/model'
import { POINT_COLOR_LABELS } from '@/lib/pointColorLabels'
import type { LookDraft } from '../lib/look'

interface LookFieldsProps {
  value: LookDraft
  onChange: (value: LookDraft) => void
}

/** 친구에게 보일 내 모습: 닉네임 · 대표 색 · 프로필 사진 */
export function LookFields({ value, onChange }: LookFieldsProps) {
  const photo = useLiveQuery(
    async () => (await db.profiles.get(PROFILE_ID))?.avatar ?? null,
  )
  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <Avatar
          size="lg"
          name={value.nickname || undefined}
          image={value.sharePhoto ? (photo ?? undefined) : undefined}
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
            onChange={(e) => onChange({ ...value, nickname: e.target.value })}
          />
        </Field>
      </div>
      <SwatchGroup
        legend="내 대표 색"
        options={POINT_COLORS.map((color) => ({
          value: color,
          label: POINT_COLOR_LABELS[color],
          color: `var(--pt-${color})`,
        }))}
        value={value.color}
        onChange={(color) => onChange({ ...value, color })}
      />
      {photo ? (
        <div>
          <CheckField
            label="프로필 사진 보여 주기"
            checked={value.sharePhoto}
            onChange={(sharePhoto) => onChange({ ...value, sharePhoto })}
          />
          <p className="text-caption text-ink-muted">
            작게 줄여서 이 챌린지 친구에게만 보여요.
          </p>
        </div>
      ) : (
        <p className="text-caption text-ink-muted">
          더보기 → 프로필에서 사진을 넣으면 친구에게 사진으로 보여요.
        </p>
      )}
    </div>
  )
}
