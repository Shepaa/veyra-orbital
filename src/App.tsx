import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { Faq } from '@/sections/Faq'
import { Hero } from '@/sections/Hero'
import { Missions } from '@/sections/Missions'

export default function App() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Missions />
        <Faq />
      </main>
      <SiteFooter />
    </>
  )
}
