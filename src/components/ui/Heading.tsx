import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const sizes = {
  '2xl': 'text-display-2xl',
  xl: 'text-display-xl',
  lg: 'text-display-lg',
  md: 'text-display-md',
} as const

type HeadingProps = ComponentProps<'h2'> & {
  as?: 'h1' | 'h2' | 'h3'
  size?: keyof typeof sizes
}

/** Display heading in the serif face. Wrap words in <em> for the italic accent. */
export function Heading({ as: Tag = 'h2', size = 'lg', className, ...props }: HeadingProps) {
  return (
    <Tag
      className={cn(
        'font-display font-normal text-balance [&_em]:text-sun [&_em]:italic',
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
