import { cva, type VariantProps } from 'class-variance-authority'
import { UserRound } from 'lucide-react'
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
}

export function Avatar({ name, imageUrl, size }: AvatarProps) {
  const label = name ? `${name} 프로필` : '프로필'
  const className = avatarVariants({ size })

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={label}
        className={cn(
          className,
          'object-cover ring-2 ring-primary ring-offset-2 ring-offset-bg',
        )}
      />
    )
  }

  const initial = Array.from(name?.trim() ?? '')[0]
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        className,
        initial
          ? 'bg-primary text-primary-ink'
          : 'border border-dashed border-ink-muted text-ink-muted',
      )}
    >
      {initial ?? <UserRound aria-hidden className="size-1/2" />}
    </span>
  )
}
