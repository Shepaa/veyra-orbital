import { lazy, Suspense, useEffect } from 'react'
import Landing from '@/pages/Landing'
import { interceptLinks, usePathname } from '@/lib/router'

// The reserve flow (forms, validation, motion) is only downloaded when someone starts booking.
const ReservePage = lazy(() => import('@/pages/reserve/ReservePage'))

export default function App() {
  const pathname = usePathname()

  useEffect(() => {
    document.addEventListener('click', interceptLinks)
    return () => document.removeEventListener('click', interceptLinks)
  }, [])

  if (pathname.startsWith('/reserve')) {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-void" />}>
        <ReservePage />
      </Suspense>
    )
  }
  return <Landing />
}
