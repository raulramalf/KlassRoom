import { NavLink } from 'react-router-dom'
import { BookOpen, House, MessageSquare, UserRound } from 'lucide-react'

/** Navegación inferior móvil: Inicio, Cursos (abre el drawer), Mensajes y Tú. */
export default function BottomNav({ onCourses, unread }: { onCourses: () => void; unread: number }) {
  return (
    <nav className="bottomnav" aria-label="Navegación móvil">
      <NavLink to="/" end><House size={20} aria-hidden="true" />Inicio</NavLink>
      <button onClick={onCourses}><BookOpen size={20} aria-hidden="true" />Cursos</button>
      <NavLink to="/messages"><MessageSquare size={20} aria-hidden="true" />Mensajes{unread > 0 && <span className="bell-badge" style={{ top: 4, right: '28%' }}>{unread}<span className="sr-only"> sin leer</span></span>}</NavLink>
      <NavLink to="/settings"><UserRound size={20} aria-hidden="true" />Tú</NavLink>
    </nav>
  )
}
