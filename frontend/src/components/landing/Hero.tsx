import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HERO, ROUTES } from '../../content/landing'
import { useScrollDepth } from './hooks'
import WorkspaceMockup from './WorkspaceMockup'

/** Hero espacial: la maqueta flota en perspectiva y reacciona al puntero, al giroscopio y al scroll (ver lib/motion.ts). */
export default function Hero({ scroller }: { scroller: () => HTMLElement | null }) {
  const ref = useScrollDepth<HTMLElement>(scroller)
  const [lead, accent] = HERO.title.split(', ')
  return (
    <section className="hero" data-stage ref={ref} aria-labelledby="hero-title">
      <div className="hero-bg" aria-hidden="true"><i className="orb o1" /><i className="orb o2" /><i className="orb o3" /><div className="floor" /></div>
      <div className="lwrap hero-in">
        <div className="hero-copy">
          <p className="leyebrow light">{HERO.eyebrow}</p>
          <h1 id="hero-title">{accent ? <>{lead}, <em>{accent}</em></> : HERO.title}</h1>
          <p className="lead">{HERO.subtitle}</p>
          <div className="row" style={{ gap: 12 }}>
            <Link className="btn primary lg" to={ROUTES.login}>{HERO.primary}</Link>
            <a className="btn lg" href="#descarga"><Download size={17} aria-hidden="true" />{HERO.secondary}</a>
          </div>
          <p className="micro">{HERO.micro}</p>
        </div>
        <div className="hero-art"><WorkspaceMockup floating /></div>
      </div>
    </section>
  )
}
