import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Archive, CalendarDays, CircleCheck, House, LogOut, Menu, MessageSquare, Moon, Plus, Search, Settings as SettingsIcon, Sun, WifiOff } from 'lucide-react'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useSessionConnection } from '../lib/chat'
import { useTheme } from '../lib/theme'
import CommandPalette from './CommandPalette'
import ErrorBoundary from './ErrorBoundary'
import NotificationBell from './NotificationBell'
import { ShortcutsModal, useShortcuts } from './Shortcuts'
import { Avatar, CourseAvatar, Mark, useDismiss } from './ui'

function NavItem({ to, end, icon, children, count, countLabel }: { to: string; end?: boolean; icon: React.ReactNode; children: React.ReactNode; count?: number; countLabel?: string }) {
  return (
    <li>
      <NavLink to={to} end={end} className="nav-link">
        {icon}<span className="grow">{children}</span>
        {count ? <span className="count">{count > 99 ? '99+' : count}<span className="sr-only"> {countLabel}</span></span> : null}
      </NavLink>
    </li>
  )
}

export default function Shell() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const [courses, setCourses] = useState<Course[]>([])
  const [todoCount, setTodoCount] = useState(0)
  const [dmUnread, setDmUnread] = useState(0)
  const [drawer, setDrawer] = useState(false)
  const [menu, setMenu] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [help, setHelp] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  const closeMenu = useCallback(() => setMenu(false), [])
  const menuRef = useDismiss<HTMLDivElement>(menu, closeMenu)
  const teacher = user?.role === 'TEACHER'
  const openHelp = useCallback(() => setHelp(true), [])
  useShortcuts(openHelp)
  useSessionConnection(user?.id, () => { api.dmUnread().then(r => setDmUnread(r.count)).catch(() => {}) })

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  // Datos laterales: se refrescan al navegar; los mensajes sin leer también cada 30 s.
  useEffect(() => {
    api.courses().then(setCourses).catch(() => setCourses([]))
    api.todo().then(t => setTodoCount(t.length)).catch(() => setTodoCount(0))
    setDrawer(false)
  }, [loc.pathname])
  useEffect(() => {
    const load = () => api.dmUnread().then(r => setDmUnread(r.count)).catch(() => {})
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [loc.pathname])

  const openPalette = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))

  return (
    <div className="app">
      <a href="#contenido" className="skip">Saltar al contenido</a>
      <header className="topbar">
        <button className="tb menu-btn" onClick={() => setDrawer(d => !d)} aria-label="Menú de navegación" aria-expanded={drawer}><Menu size={20} /></button>
        <Link to="/" className="site-brand"><Mark /><span className="name">KlassRoom</span><span className="sr-only"> — ir al inicio</span></Link>
        <button className="tb-search" onClick={openPalette}>
          <Search size={15} aria-hidden="true" /><span className="label">Buscar cursos, tareas y personas</span><kbd aria-hidden="true">Ctrl K</kbd>
        </button>
        <span className="grow" />
        <button className="tb" onClick={toggle} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} title="Cambiar tema">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <NotificationBell />
        <div className="menu-wrap" ref={menuRef}>
          <button className="tb" onClick={() => setMenu(m => !m)} aria-expanded={menu}><span className="sr-only">Cuenta de {user?.name}</span>{user && <Avatar name={user.name} size="sm" />}</button>
          {menu && user && (
            <div className="dropdown narrow" style={{ padding: 0 }}>
              <div className="row nowrap" style={{ padding: 12, borderBottom: '1px solid var(--border-strong)' }}>
                <Avatar name={user.name} size="lg" />
                <div style={{ minWidth: 0 }}><strong>{user.name}</strong><div className="muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</div><span className="badge" style={{ marginTop: 4 }}>{teacher ? 'Profesor' : 'Alumno'}</span></div>
              </div>
              <button className="menu-item" onClick={() => { setMenu(false); nav('/settings') }}><SettingsIcon size={15} />Ajustes</button>
              <button className="menu-item" onClick={logout}><LogOut size={15} />Cerrar sesión</button>
            </div>
          )}
        </div>
      </header>

      <nav className={`sidenav${drawer ? ' open' : ''}`} aria-label="Principal">
        <p className="nav-section" aria-hidden="true">Espacio de trabajo</p>
        <ul className="nav-list" aria-label="Espacio de trabajo">
          <NavItem to="/" end icon={<House size={17} />}>Inicio</NavItem>
          <NavItem to="/messages" icon={<MessageSquare size={17} />} count={dmUnread} countLabel="sin leer">Mensajes</NavItem>
          <NavItem to="/calendar" icon={<CalendarDays size={17} />}>Calendario</NavItem>
          <NavItem to="/todo" icon={<CircleCheck size={17} />} count={todoCount} countLabel={teacher ? 'por calificar' : 'pendientes'}>{teacher ? 'Por calificar' : 'Pendientes'}</NavItem>
        </ul>
        <p className="nav-section">
          <span aria-hidden="true">Mis cursos</span>
          <button className="ghost icon small" onClick={() => nav('/?nuevo=1')} aria-label={teacher ? 'Crear curso' : 'Unirse a un curso'} title={teacher ? 'Crear curso' : 'Unirse a un curso'}><Plus size={15} /></button>
        </p>
        <ul className="nav-list" aria-label="Mis cursos">
          {courses.map(c => (
            <li key={c.id}>
              <NavLink to={`/courses/${c.id}`} className="nav-link" title={c.title}>
                <CourseAvatar title={c.title} color={c.color} /><span className="grow">{c.title}</span>
              </NavLink>
            </li>
          ))}
          {courses.length === 0 && <li className="faint" style={{ padding: '4px 16px', fontSize: 13 }}>{teacher ? 'Crea tu primer curso con +' : 'Únete a un curso con +'}</li>}
        </ul>
        <p className="nav-section" aria-hidden="true">Cuenta</p>
        <ul className="nav-list" aria-label="Cuenta">
          <NavItem to="/archived" icon={<Archive size={17} />}>Archivo</NavItem>
          <NavItem to="/settings" icon={<SettingsIcon size={17} />}>Ajustes</NavItem>
        </ul>
        {user && (
          <div className="side-user">
            <Avatar name={user.name} />
            <div className="who"><strong>{user.name}</strong><span>{teacher ? 'Profesor' : 'Alumno'}</span></div>
            <button className="ghost icon small" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={15} aria-hidden="true" /></button>
          </div>
        )}
      </nav>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}

      {!online && <div className="offline" role="alert"><WifiOff size={14} style={{ verticalAlign: -2, marginRight: 6 }} />Sin conexión. Reconectando…</div>}
      <div className="main-scroll"><main className="main" id="contenido" tabIndex={-1}><ErrorBoundary key={loc.pathname}><Outlet /></ErrorBoundary></main></div>
      <CommandPalette />
      {help && <ShortcutsModal onClose={() => setHelp(false)} />}
    </div>
  )
}
