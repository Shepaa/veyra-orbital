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

export default function Landing() {
  return (
    <>
      <SmoothScroll />
      <ScrollReveal />
      <SiteHeader />
      <main>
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
