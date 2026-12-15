import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  // 높이는 글자 크기를 따라가되 터치 영역(tap)보다 4px 낮은 곳에서 멈춘다.
  "inline-flex min-h-button shrink-0 items-center justify-center gap-2 rounded-button px-5 text-button font-semibold select-none hover:brightness-95 active:brightness-90 disabled:pointer-events-none disabled:opacity-40 motion-safe:transition-[filter] [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        // 밝은 머스터드는 흰 바탕에서 윤곽이 약해 그림자를 더한다.
        primary:
          "bg-primary text-primary-ink [html[data-pt='mustard']:not(.dark)_&]:shadow-fab",
        secondary: 'bg-surface-muted text-ink',
        ghost: 'text-primary-text hover:bg-surface-muted',
        danger: 'border border-line text-expense hover:bg-surface-muted',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
)

type ButtonProps = ButtonPrimitive.Props & VariantProps<typeof buttonVariants>

export function Button({ className, variant, ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  )
}
