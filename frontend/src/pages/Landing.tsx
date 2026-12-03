import { useCallback, useEffect, useRef } from 'react'
import { SEO } from '../content/landing'
import Download from '../components/landing/Download'
import Faq from '../components/landing/Faq'
import FeaturedCourses from '../components/landing/FeaturedCourses'
import FinalCta from '../components/landing/FinalCta'
import Footer from '../components/landing/Footer'
import Hero from '../components/landing/Hero'
import Navbar from '../components/landing/Navbar'
import Pricing from '../components/landing/Pricing'
import ShortcutsStrip from '../components/landing/ShortcutsStrip'
import SocialProof from '../components/landing/SocialProof'
import Testimonials from '../components/landing/Testimonials'
import Tour from '../components/landing/Tour'
import WebOrDesktop from '../components/landing/WebOrDesktop'
import WhatIs from '../components/landing/WhatIs'

/** Landing pública. Solo presentación: los botones apuntan a rutas existentes (ver content/landing.ts). */
export default function Landing() {
  const host = useRef<HTMLDivElement>(null)
  const scroller = useCallback(() => host.current, [])
  useEffect(() => { document.title = SEO.title }, [])
  return (
    <div className="landing" ref={host}>
      <a href="#principal" className="skip">Saltar al contenido</a>
      <Navbar scroller={scroller} />
      <main id="principal" tabIndex={-1}>
        <Hero scroller={scroller} />
        <SocialProof />
        <WhatIs />
        <Tour />
        <WebOrDesktop />
        <Download />
        <ShortcutsStrip />
        <FeaturedCourses />
        <Testimonials />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}
