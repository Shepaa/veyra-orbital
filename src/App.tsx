import { lazy, Suspense, useEffect } from 'react'
import Landing from '@/pages/Landing'
import NotFound from '@/pages/NotFound'
import { interceptLinks, usePathname } from '@/lib/router'

// The reserve flow (forms, validation, motion) is only downloaded when someone starts booking.
const ReservePage = lazy(() => import('@/pages/reserve/ReservePage'))

export default function App() {
  const pathname = usePathname()

  useEffect(() => {
    document.addEventListener('click', interceptLinks)
    return () => document.removeEventListener('click', interceptLinks)
  }, [])

  // Keep in sync with the rewrites in vercel.json — anything else is served 404.html.
  if (pathname === '/reserve') {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-void" />}>
        <ReservePage />
      </Suspense>
    )
  }
  if (pathname === '/' || pathname === '/index.html') return <Landing />
  return <NotFound pathname={pathname} />
}
