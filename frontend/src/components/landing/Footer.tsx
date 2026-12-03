import { Globe } from 'lucide-react'
import { FOOTER } from '../../content/landing'
import { Mark } from '../ui'

export default function Footer() {
  return (
    <footer className="lfoot">
      <div className="lwrap">
        <div className="lfoot-grid">
          <div><div className="lbrand"><Mark /><span>KlassRoom</span></div><p className="muted" style={{ maxWidth: 280, marginTop: 8 }}>Workspace de aprendizaje para aprender en comunidad.</p></div>
          {FOOTER.map(col => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="section-title">{col.title}</h2>
              <ul>{col.links.map(l => <li key={l.label}>{'href' in l && l.href ? <a href={l.href}>{l.label}</a> : <span className="faint">{l.label} · próximamente</span>}</li>)}</ul>
            </nav>
          ))}
        </div>
        <div className="lfoot-bottom"><span>© {new Date().getFullYear()} KlassRoom</span><span className="row" style={{ gap: 6 }}><Globe size={14} aria-hidden="true" />Español</span></div>
      </div>
    </footer>
  )
}
