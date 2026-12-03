import { Moon, Sun } from 'lucide-react'
import { SHORTCUTS } from '../../content/landing'
import { useTheme } from '../../lib/theme'

export default function ShortcutsStrip() {
  const { theme, toggle } = useTheme()
  return (
    <section className="lsec" id="atajos" aria-labelledby="sc-h">
      <div className="lwrap" style={{ textAlign: 'center' }}>
        <p className="leyebrow">Rápida de verdad</p>
        <h2 id="sc-h" className="ltitle">Atajos y detalles</h2>
        <ul className="chips">{SHORTCUTS.map(s => <li key={s.keys}><kbd>{s.keys}</kbd> {s.label}</li>)}</ul>
        <button className="lg" onClick={toggle} aria-pressed={theme === 'dark'}>{theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}Probar el modo {theme === 'dark' ? 'claro' : 'oscuro'}</button>
      </div>
    </section>
  )
}
