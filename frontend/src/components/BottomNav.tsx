import { NavLink } from 'react-router-dom'
import { BookOpen, GraduationCap, House, Menu, MessageSquare, Users } from 'lucide-react'
import { useAuth } from '../lib/auth'

/** Navegación inferior móvil: Panel, Clases, Mensajes y Menú (abre el cajón con el resto de secciones). */
export default function BottomNav({ onMenu, unread }: { onMenu: () => void; unread: number }) {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') {
    return (
      <nav className="bottomnav" aria-label="Navegación móvil">
        <NavLink to="/" end><House size={20} aria-hidden="true" />Panel</NavLink>
        <NavLink to="/admin/users"><Users size={20} aria-hidden="true" />Usuarios</NavLink>
        <NavLink to="/admin/courses"><BookOpen size={20} aria-hidden="true" />Clases</NavLink>
        <button onClick={onMenu}><Menu size={20} aria-hidden="true" />Menú</button>
      </nav>
    )
  }
  return (
    <nav className="bottomnav" aria-label="Navegación móvil">
      <NavLink to="/" end><House size={20} aria-hidden="true" />Panel</NavLink>
      <NavLink to="/classes"><GraduationCap size={20} aria-hidden="true" />Clases</NavLink>
      <NavLink to="/messages"><MessageSquare size={20} aria-hidden="true" />Mensajes{unread > 0 && <span className="bell-badge" style={{ top: 6, right: '28%' }}>{unread}<span className="sr-only"> sin leer</span></span>}</NavLink>
      <button onClick={onMenu}><Menu size={20} aria-hidden="true" />Menú</button>
    </nav>
  )
}
