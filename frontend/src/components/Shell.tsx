import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import CommandPalette from './CommandPalette'
import { Logo } from './ui'

export default function Shell() {
  const { user, logout } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const loc = useLocation()

  // Recarga la lista al navegar (p. ej. tras crear o unirse a un curso).
  useEffect(() => { api.courses().then(setCourses).catch(() => setCourses([])) }, [loc.pathname])

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Logo /></span>KlassRoom</div>
        <NavLink to="/" end className="nav-link">Mis cursos</NavLink>
        <div className="nav-label">Cursos</div>
        {courses.map(c => <NavLink key={c.id} to={`/courses/${c.id}`} className="nav-link" title={c.title}>{c.title}</NavLink>)}
        <div className="sidebar-foot">
          <button className="ghost small" onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}>
            Buscar <kbd>Ctrl K</kbd>
          </button>
          <div className="user-chip">
            <span className="avatar">{user?.name.charAt(0).toUpperCase()}</span>
            <div><strong>{user?.name}</strong><small>{user?.role === 'TEACHER' ? 'Profesor' : 'Alumno'}</small></div>
          </div>
          <button className="ghost small" onClick={logout}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
      <CommandPalette />
    </div>
  )
}
