import { FACTS } from '../../content/landing'

export default function SocialProof() {
  return (
    <section className="lsec tint-sec" aria-label="Datos del producto">
      <div className="lwrap">
        <ul className="facts">{FACTS.map(f => <li key={f.value}><strong>{f.value}</strong><span>{f.label}</span></li>)}</ul>
        <p className="facts-note">Integra con <span className="logo-chip">Google Meet</span><span className="logo-chip">Navegadores modernos</span><span className="logo-chip">Instalable (PWA)</span></p>
      </div>
    </section>
  )
}
