import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/useReducedMotion'

/**
 * Fades up every `[data-reveal]` element the first time it enters the viewport, batched so
 * siblings arriving together stagger. Without JS or under reduced motion, content is simply there.
 */
export function ScrollReveal() {
  const reducedMotion = useReducedMotion()

  useGSAP(
    () => {
      if (reducedMotion) return
      const targets = gsap.utils.toArray<HTMLElement>('[data-reveal]')
      // Opacity, not visibility: hidden-until-scrolled content must stay readable by assistive tech.
      gsap.set(targets, { opacity: 0, y: 40 })
      ScrollTrigger.batch(targets, {
        start: 'top 88%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 1.2,
            ease: 'expo.out',
            stagger: 0.09,
            overwrite: true,
          }),
      })
    },
    { dependencies: [reducedMotion], revertOnUpdate: true },
  )

  return null
}
