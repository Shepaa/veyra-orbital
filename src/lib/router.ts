import { useEffect, useSyncExternalStore } from 'react'
import { ScrollTrigger } from '@/lib/gsap'

const NAVIGATE = 'veyra:navigate'

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  window.addEventListener(NAVIGATE, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(NAVIGATE, onChange)
  }
}

/** Current pathname, re-rendering on navigate() and back/forward. */
export function usePathname() {
  return useSyncExternalStore(
    subscribe,
    // "/reserve/" and "/reserve" are the same page (Vercel redirects the slash away too).
    () => window.location.pathname.replace(/(.)\/+$/, '$1'),
    () => '/',
  )
}

/**
 * Client-side navigation for our two pages. Uses the View Transitions API for a crossfade
 * where supported; hash targets (e.g. "/#missions") are scrolled to after the swap.
 */
export function navigate(to: string) {
  const url = new URL(to, window.location.href)
  const update = () => {
    window.history.pushState(null, '', url)
    window.dispatchEvent(new Event(NAVIGATE))
    // Hash targets on another page don't exist yet; that page scrolls to them once it has
    // rendered and laid out (see useScrollToHash).
    const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)))
    if (target) target.scrollIntoView()
    else if (!url.hash) window.scrollTo(0, 0)
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (document.startViewTransition && !reduced) document.startViewTransition(update)
  else update()
}

/** Turns plain same-origin <a href="/…"> clicks into client-side navigations. */
export function interceptLinks(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const anchor = (event.target as Element).closest('a')
  if (!anchor || anchor.target || anchor.hasAttribute('download')) return
  const href = anchor.getAttribute('href')
  if (!href?.startsWith('/') || href.startsWith('//')) return
  const url = new URL(href, window.location.href)
  // Same-page hash links are left to the browser (and Lenis).
  if (url.pathname === window.location.pathname && url.hash) return
  event.preventDefault()
  navigate(href)
}

/**
 * Scrolls to the URL's #target after the page mounts — for links arriving from another page and
 * for direct visits. Runs after child effects, so pinned sections have added their scroll
 * distance; one frame later layout has settled.
 */
export function useScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh()
      document.getElementById(id)?.scrollIntoView()
    })
    return () => cancelAnimationFrame(frame)
  }, [])
}
