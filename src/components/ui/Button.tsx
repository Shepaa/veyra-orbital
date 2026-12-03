import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const variants = {
  primary: 'bg-ink text-void hover:bg-sun disabled:bg-ink-faint disabled:text-void/70',
  ghost:
    'border border-line-strong bg-void/30 text-ink backdrop-blur-md hover:border-ink hover:bg-ink/5 disabled:text-ink-faint disabled:border-line',
} as const

type Variant = keyof typeof variants

const base =
  'group inline-flex h-12 items-center justify-center gap-3 rounded-full px-6 text-sm font-medium tracking-wide transition-colors duration-700 ease-orbit disabled:cursor-not-allowed'

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="transition-transform duration-700 ease-orbit group-hover:translate-x-1 group-disabled:translate-x-0"
    >
      →
    </span>
  )
}

type ButtonProps = ComponentProps<'button'> & { variant?: Variant; arrow?: boolean }

export function Button({
  variant = 'primary',
  arrow = false,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={cn(base, variants[variant], className)} {...props}>
      {children}
      {arrow && <Arrow />}
    </button>
  )
}

type ButtonLinkProps = ComponentProps<'a'> & { variant?: Variant; arrow?: boolean }

/** Same look as Button, for navigation (anchors, routes). */
export function ButtonLink({
  variant = 'primary',
  arrow = false,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <a className={cn(base, variants[variant], className)} {...props}>
      {children}
      {arrow && <Arrow />}
    </a>
  )
}
