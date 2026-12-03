import { ScrollReveal } from '@/components/ScrollReveal'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { SmoothScroll } from '@/components/SmoothScroll'
import { Faq } from '@/sections/Faq'
import { Hero } from '@/sections/Hero'
import { Journey } from '@/sections/Journey'
import { LiveOrbit } from '@/sections/LiveOrbit'
import { Missions } from '@/sections/Missions'
import { Station } from '@/sections/Station'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { useScrollToHash } from '@/lib/router'

export default function Landing() {
  useDocumentTitle(null)
  useScrollToHash()

  return (
    <>
      <SmoothScroll />
      <ScrollReveal />
      <a
        href="#content"
        className="sr-only z-50 rounded-full bg-ink px-5 py-3 text-sm text-void focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="content">
        <Hero />
        <Journey />
        <Station />
        <LiveOrbit />
        <Missions />
        <Faq />
      </main>
      <SiteFooter />
    </>
  )
}
