import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

type EyebrowProps = ComponentProps<'p'> & {
  /** Optional chapter index, rendered as "01 —" before the label. */
  index?: number
}

export function Eyebrow({ index, className, children, ...props }: EyebrowProps) {
  return (
    <p
      className={cn(
        'flex items-center gap-3 font-mono text-eyebrow text-ink-muted uppercase',
        className,
      )}
      {...props}
    >
      {index !== undefined && (
        <span className="text-sun">
          {String(index).padStart(2, '0')} <span aria-hidden="true">—</span>
        </span>
      )}
      {children}
    </p>
  )
}
