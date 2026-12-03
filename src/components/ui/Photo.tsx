import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

type PhotoProps = Omit<ComponentProps<'img'>, 'src' | 'srcSet'> & {
  /** Base name in /public/images — expects `<name>.webp` and `<name>-sm.webp`. */
  name: string
  /** Intrinsic size of the full image (prevents layout shift). */
  width: number
  height: number
  smallWidth: number
}

/** Responsive WebP with a small variant for phones. Lazy by default. */
export function Photo({ name, width, height, smallWidth, className, alt, ...props }: PhotoProps) {
  return (
    <img
      src={`/images/${name}.webp`}
      srcSet={`/images/${name}-sm.webp ${smallWidth}w, /images/${name}.webp ${width}w`}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn('size-full object-cover', className)}
      {...props}
    />
  )
}
