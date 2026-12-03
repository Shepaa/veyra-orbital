import { useEffect, useState, type RefObject } from 'react'

/** True while the element is within `margin` of the viewport. */
export function useInView(ref: RefObject<Element | null>, margin = '200px') {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: margin,
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, margin])
  return inView
}
