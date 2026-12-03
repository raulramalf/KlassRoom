import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HERO, ROUTES } from '../../content/landing'
import { useParallax } from './hooks'
import WorkspaceMockup from './WorkspaceMockup'

export default function Hero({ scroller }: { scroller: () => HTMLElement | null }) {
  const par = useParallax<HTMLDivElement>(scroller)
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="lwrap hero-in">
        <div className="hero-copy">
          <p className="leyebrow">{HERO.eyebrow}</p>
          <h1 id="hero-title">{HERO.title}</h1>
          <p className="lead">{HERO.subtitle}</p>
          <div className="row" style={{ gap: 12 }}>
            <Link className="btn primary lg" to={ROUTES.login}>{HERO.primary}</Link>
            <a className="btn lg" href="#descarga"><Download size={17} aria-hidden="true" />{HERO.secondary}</a>
          </div>
          <p className="micro">{HERO.micro}</p>
        </div>
        <div className="hero-art" ref={par}><WorkspaceMockup floating /></div>
      </div>
    </section>
  )
}
