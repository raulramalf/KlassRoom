import { Check, Globe, MonitorDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { COMPARE, ROUTES } from '../../content/landing'

export default function WebOrDesktop() {
  return (
    <section className="lsec" aria-labelledby="wod-h">
      <div className="lwrap">
        <div className="lhead"><p className="leyebrow">Dónde usarla</p><h2 id="wod-h" className="ltitle">En la web o en tu escritorio</h2></div>
        <div className="lcards two">
          {COMPARE.map(c => (
            <article key={c.id} className="lcard" data-tilt="4">
              <span className="licon">{c.id === 'web' ? <Globe size={22} aria-hidden="true" /> : <MonitorDown size={22} aria-hidden="true" />}</span>
              <span className="badge brand">{c.badge}</span>
              <h3>{c.title}</h3>
              <ul className="checks" style={{ gridTemplateColumns: '1fr' }}>{c.points.map(p => <li key={p}><Check size={16} aria-hidden="true" />{p}</li>)}</ul>
              {c.id === 'web' ? <Link className="btn primary" to={ROUTES.login}>{c.cta}</Link> : <a className="btn" href="#descarga">{c.cta}</a>}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
