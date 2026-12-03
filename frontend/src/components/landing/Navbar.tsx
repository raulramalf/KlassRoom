import { useEffect, useState } from 'react'
import { Menu, Moon, Orbit, Sun, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { NAV, ROUTES } from '../../content/landing'
import { useMotion } from '../../lib/motion'
import { useTheme } from '../../lib/theme'
import { Mark } from '../ui'

export default function Navbar({ scroller }: { scroller: () => HTMLElement | null }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { theme, toggle } = useTheme()
  const { full, toggle: toggleMotion } = useMotion()
  useEffect(() => {
    const host = scroller()
    if (!host) return
    const on = () => setScrolled(host.scrollTop > 8)
    on(); host.addEventListener('scroll', on, { passive: true })
    return () => host.removeEventListener('scroll', on)
  }, [scroller])
  return (
    <header className={`lnav${scrolled ? ' scrolled' : ''}`}>
      <div className="lwrap lnav-in">
        <Link to="/" className="lbrand"><Mark /><span>KlassRoom</span></Link>
        <nav className={`lnav-links${open ? ' open' : ''}`} aria-label="Secciones">
          {NAV.map(n => <a key={n.href} href={n.href} onClick={() => setOpen(false)}>{n.label}</a>)}
          <div className="lnav-cta-m"><Link className="btn" to={ROUTES.login}>Iniciar sesión</Link><Link className="btn primary" to={ROUTES.register}>Empezar gratis</Link></div>
        </nav>
        <div className="lnav-actions">
          <button className="ghost icon" onClick={toggleMotion} aria-label="Reducir movimiento" aria-pressed={!full} title={full ? 'Reducir movimiento' : 'Activar movimiento'}><Orbit size={17} aria-hidden="true" /></button>
          <button className="ghost icon" onClick={toggle} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>{theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}</button>
          <Link className="btn ghost lnav-d" to={ROUTES.login}>Iniciar sesión</Link>
          <Link className="btn primary lnav-d" to={ROUTES.register}>Empezar gratis</Link>
          <button className="ghost icon lnav-burger" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Menú">{open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}</button>
        </div>
      </div>
    </header>
  )
}
