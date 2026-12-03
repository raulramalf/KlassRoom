import { useState } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PRICING, ROUTES } from '../../content/landing'
import { ExampleTag } from '../ui'

export default function Pricing() {
  const [yearly, setYearly] = useState(false)
  return (
    <section className="lsec tint-sec" id="precios" aria-labelledby="pr-h">
      <div className="lwrap">
        <div className="lhead"><p className="leyebrow">Precios</p><h2 id="pr-h" className="ltitle">Empieza gratis</h2><p className="lead"><ExampleTag>{PRICING.note}</ExampleTag></p>
          <div className="segmented" role="group" aria-label="Facturación" style={{ marginTop: 12 }}>
            <button className={!yearly ? 'on' : ''} aria-pressed={!yearly} onClick={() => setYearly(false)}>Mensual</button>
            <button className={yearly ? 'on' : ''} aria-pressed={yearly} onClick={() => setYearly(true)}>Anual</button>
          </div>
        </div>
        {/* TODO: [PRECIOS] — conectar con los planes reales */}
        <div className="lcards">
          {PRICING.plans.map(p => (
            <article key={p.id} className={`lcard plan${p.recommended ? ' rec' : ''}`} data-tilt="4">
              {p.recommended && <span className="badge coral">Recomendado</span>}
              <h3>{p.name}</h3><p className="muted">{p.desc}</p>
              <p className="price-big">{(yearly ? p.yearly : p.monthly) === 0 ? 'Gratis' : <>{yearly ? p.yearly : p.monthly} € <small>/{yearly ? 'año' : 'mes'}</small></>}</p>
              <ul className="checks" style={{ gridTemplateColumns: '1fr' }}>{p.features.map(f => <li key={f}><Check size={16} aria-hidden="true" />{f}</li>)}</ul>
              <Link className={`btn ${p.recommended ? 'primary' : ''}`} to={ROUTES.register}>Empezar con {p.name}</Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
