import { cva, type VariantProps } from 'class-variance-authority'
import { UserRound } from 'lucide-react'
import { useCallback } from 'react'
import { cn } from '@/lib/utils'

const avatarVariants = cva(
  'grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold',
  {
    variants: {
      size: {
        sm: 'size-7 text-caption',
        md: 'size-10 text-body',
        lg: 'size-18 text-title-lg',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

interface AvatarProps extends VariantProps<typeof avatarVariants> {
  name?: string
  imageUrl?: string
  /** DB에 저장한 사진. imageUrl보다 먼저 쓴다. */
  image?: Blob
  /** muted: 이니셜을 포인트 색 대신 차분한 면에(다른 사람 프로필) */
  tone?: 'primary' | 'muted'
  className?: string
}

export function Avatar({
  name,
  imageUrl,
  image,
  size,
  tone = 'primary',
  className: extra,
}: AvatarProps) {
  const label = name ? `${name} 프로필` : '프로필'
  const className = cn(avatarVariants({ size }), extra)

  const imageClass = cn(className, 'object-cover')

  if (image) {
    return <BlobImage image={image} alt={label} className={imageClass} />
  }
  if (imageUrl) {
    return <img src={imageUrl} alt={label} className={imageClass} />
  }

  const initial = Array.from(name?.trim() ?? '')[0]
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        className,
        initial
          ? tone === 'muted'
            ? 'bg-surface-muted text-ink'
            : 'bg-primary text-primary-ink'
          : 'border border-dashed border-ink-muted text-ink-muted',
      )}
    >
      {initial ?? <UserRound aria-hidden className="size-1/2" />}
    </span>
  )
}

interface BlobImageProps {
  image: Blob
  alt: string
  className: string
}

/** 주소를 만들어 보여주고, 사진이 바뀌거나 사라지면 주소를 지워 메모리를 비운다. */
function BlobImage({ image, alt, className }: BlobImageProps) {
  const showImage = useCallback(
    (element: HTMLImageElement | null) => {
      if (!element) return
      const url = URL.createObjectURL(image)
      element.src = url
      return () => URL.revokeObjectURL(url)
    },
    [image],
  )
  return <img ref={showImage} alt={alt} className={className} />
}
