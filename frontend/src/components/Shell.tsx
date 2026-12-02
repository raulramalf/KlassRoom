import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import CommandPalette from './CommandPalette'
import NotificationBell from './NotificationBell'
import { Avatar, Logo, useDismiss } from './ui'

export default function Shell() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const [courses, setCourses] = useState<Course[]>([])
  const [todoCount, setTodoCount] = useState(0)
  const [drawer, setDrawer] = useState(false)
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  const closeMenu = useCallback(() => setMenu(false), [])
  const menuRef = useDismiss<HTMLDivElement>(menu, closeMenu)

  // Recarga datos laterales al navegar (crear/unirse/archivar, tareas entregadas…).
  useEffect(() => {
    api.courses().then(setCourses).catch(() => setCourses([]))
    api.todo().then(t => setTodoCount(t.length)).catch(() => setTodoCount(0))
    setDrawer(false)
  }, [loc.pathname])

  const openPalette = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))

  return (
    <div className="app">
      <aside className={`sidebar${drawer ? ' open' : ''}`} aria-label="Navegación principal">
        <div className="brand"><span className="brand-mark"><Logo /></span>KlassRoom</div>
        <NavLink to="/" end className="nav-link"><span className="nav-ico">🏠</span><span className="grow">Inicio</span></NavLink>
        <NavLink to="/calendar" className="nav-link"><span className="nav-ico">📅</span><span className="grow">Calendario</span></NavLink>
        <NavLink to="/todo" className="nav-link"><span className="nav-ico">✅</span><span className="grow">{user?.role === 'TEACHER' ? 'Por calificar' : 'Pendientes'}</span>{todoCount > 0 && <span className="count">{todoCount}</span>}</NavLink>
        <div className="nav-label">Mis cursos</div>
        {courses.map(c => (
          <NavLink key={c.id} to={`/courses/${c.id}`} className="nav-link" title={c.title}>
            <span className="cdot" style={{ background: c.color }} /><span className="grow">{c.title}</span>
          </NavLink>
        ))}
        {courses.length === 0 && <span className="faint" style={{ padding: '4px 12px', fontSize: 13 }}>Sin cursos todavía</span>}
        <NavLink to="/archived" className="nav-link" style={{ marginTop: 6 }}><span className="nav-ico">🗄️</span><span className="grow">Archivados</span></NavLink>
      </aside>
      {drawer && <div className="overlay" style={{ zIndex: 44, padding: 0 }} onClick={() => setDrawer(false)} />}

      <div className="content">
        <header className="topbar">
          <button className="ghost icon menu-btn" onClick={() => setDrawer(d => !d)} aria-label="Abrir menú">☰</button>
          <button className="search-btn" onClick={openPalette} aria-label="Buscar o ejecutar un comando">
            <span>🔍 <span className="hide-sm">Buscar cursos y acciones…</span></span><kbd className="hide-sm">Ctrl K</kbd>
          </button>
          <span className="grow" />
          <button className="ghost icon" onClick={toggle} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} title="Cambiar tema">{theme === 'dark' ? '☀️' : '🌙'}</button>
          <NotificationBell />
          <div className="menu-wrap" ref={menuRef}>
            <button className="ghost icon" onClick={() => setMenu(m => !m)} aria-label="Cuenta" aria-expanded={menu}>{user && <Avatar name={user.name} />}</button>
            {menu && user && (
              <div className="dropdown narrow" style={{ padding: 8 }}>
                <div className="row nowrap" style={{ padding: 8 }}><Avatar name={user.name} size="lg" /><div><strong>{user.name}</strong><div className="muted" style={{ fontSize: 12 }}>{user.email}</div><span className="badge" style={{ marginTop: 4 }}>{user.role === 'TEACHER' ? 'Profesor' : 'Alumno'}</span></div></div>
                <button className="menu-item" onClick={logout}>Cerrar sesión</button>
              </div>
            )}
          </div>
        </header>
        <main className="main"><Outlet /></main>
      </div>
      <CommandPalette />
    </div>
  )
}
