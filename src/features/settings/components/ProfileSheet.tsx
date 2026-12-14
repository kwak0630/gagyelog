import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useRef, useState } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { BottomSheet } from '@/components/common/BottomSheet'
import { Field } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { PROFILE_ID } from '@/db/seed'
import type { Profile } from '@/domain/model'
import { showUndoToast } from '@/lib/toast'
import {
  AVATAR_SIZE,
  DEFAULT_CROP,
  drawCrop,
  toAvatarBlob,
  type Crop,
} from '../lib/cropImage'
import { updateProfile } from '../lib/settingsRepository'

interface ProfileSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ProfileSheet({ open, onOpenChange }: ProfileSheetProps) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="프로필">
      <ProfileLoader onClose={() => onOpenChange(false)} />
    </BottomSheet>
  )
}

function ProfileLoader({ onClose }: { onClose: () => void }) {
  const profile = useLiveQuery(() => db.profiles.get(PROFILE_ID))
  return profile ? <ProfileForm profile={profile} onClose={onClose} /> : null
}

interface ProfileFormProps {
  profile: Profile
  onClose: () => void
}

function ProfileForm({ profile, onClose }: ProfileFormProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)
  /** 새로 골라 자르고 있는 사진 */
  const [image, setImage] = useState<ImageBitmap>()
  const [crop, setCrop] = useState(DEFAULT_CROP)
  const [error, setError] = useState('')
  const [isSaving, setSaving] = useState(false)

  async function pick(file: File) {
    setError('')
    try {
      const bitmap = await createImageBitmap(file)
      setImage(bitmap)
      setCrop(DEFAULT_CROP)
    } catch {
      setError('열 수 없는 사진이에요. JPG나 PNG 사진을 골라 주세요.')
    }
  }

  async function save() {
    if (isSaving) return
    setSaving(true)
    try {
      const undo = await updateProfile({
        name: name.trim(),
        avatar:
          image && canvas.current ? await toAvatarBlob(canvas.current) : avatar,
      })
      showUndoToast('프로필을 저장했어요.', undo)
      onClose()
    } catch {
      setError('저장하지 못했어요. 잠시 뒤 다시 해 주세요.')
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-3 pt-2">
        {image ? (
          <CropPreview canvasRef={canvas} image={image} crop={crop} />
        ) : (
          <Avatar name={name} image={avatar} size="lg" />
        )}
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => fileInput.current?.click()}
          >
            사진 고르기
          </Button>
          {(image ?? avatar) && (
            <Button
              variant="ghost"
              onClick={() => {
                setImage(undefined)
                setAvatar(undefined)
              }}
            >
              사진 빼기
            </Button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          aria-label="프로필 사진"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void pick(file)
          }}
        />
      </div>

      <div className="divide-y divide-line border-y border-line">
        {image && (
          <>
            <Slider
              label="확대"
              min={1}
              max={4}
              step={0.1}
              value={crop.zoom}
              onChange={(zoom) => setCrop({ ...crop, zoom })}
            />
            <Slider
              label="좌우 위치"
              value={crop.x}
              onChange={(x) => setCrop({ ...crop, x })}
            />
            <Slider
              label="위아래 위치"
              value={crop.y}
              onChange={(y) => setCrop({ ...crop, y })}
            />
          </>
        )}
        <Field label="이름">
          <input
            type="text"
            className="min-h-tap w-full min-w-0 flex-1 bg-transparent"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={20}
            placeholder="가계부에 보일 이름"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
      </div>

      <p role="alert" className="text-label text-expense empty:hidden">
        {error}
      </p>
      <Button
        className="w-full"
        disabled={isSaving}
        onClick={() => void save()}
      >
        저장
      </Button>
    </div>
  )
}

interface CropPreviewProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  image: ImageBitmap
  crop: Crop
}

/** 보이는 그대로 저장되도록 저장할 캔버스를 그대로 보여준다. */
function CropPreview({ canvasRef, image, crop }: CropPreviewProps) {
  const draw = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      canvasRef.current = canvas
      if (canvas) drawCrop(canvas, image, crop)
    },
    [canvasRef, image, crop],
  )
  return (
    <canvas
      ref={draw}
      width={AVATAR_SIZE}
      height={AVATAR_SIZE}
      role="img"
      aria-label="자른 사진 미리보기"
      className="size-40 rounded-full"
    />
  )
}

interface SliderProps {
  label: string
  min?: number
  max?: number
  step?: number
  value: number
  onChange: (value: number) => void
}

function Slider({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  onChange,
}: SliderProps) {
  return (
    <Field label={label}>
      <input
        type="range"
        className="min-h-tap min-w-0 flex-1 accent-primary-text"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </Field>
  )
}
