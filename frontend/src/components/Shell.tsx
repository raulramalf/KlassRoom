import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Archive, CalendarDays, CircleCheck, House, LogOut, Menu, MessageSquare, Moon, Plus, Search, Settings as SettingsIcon, Sun, WifiOff } from 'lucide-react'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import CommandPalette from './CommandPalette'
import NotificationBell from './NotificationBell'
import ErrorBoundary from './ErrorBoundary'
import { ShortcutsModal, useShortcuts } from './Shortcuts'
import { Avatar, CourseAvatar, Logo, useDismiss } from './ui'

function RailLink({ to, end, icon, label, badge }: { to: string; end?: boolean; icon: React.ReactNode; label: string; badge?: number }) {
  return (
    <NavLink to={to} end={end} className="rail-link" aria-label={label}>
      {icon}<span>{label}</span>
      {badge ? <span className="rail-badge">{badge > 99 ? '99+' : badge}</span> : null}
    </NavLink>
  )
}

export default function Shell() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const [courses, setCourses] = useState<Course[]>([])
  const [todoCount, setTodoCount] = useState(0)
  const [drawer, setDrawer] = useState(false)
  const [menu, setMenu] = useState(false)
  const [dmUnread, setDmUnread] = useState(0)
  const [online, setOnline] = useState(navigator.onLine)
  const [help, setHelp] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  const closeMenu = useCallback(() => setMenu(false), [])
  const menuRef = useDismiss<HTMLDivElement>(menu, closeMenu)
  const teacher = user?.role === 'TEACHER'
  const openHelp = useCallback(() => setHelp(true), [])
  useShortcuts(openHelp)

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  // Mensajes privados sin leer (se refresca al navegar y cada 30 s).
  useEffect(() => {
    const load = () => api.dmUnread().then(r => setDmUnread(r.count)).catch(() => {})
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [loc.pathname])

  // Recarga datos laterales al navegar (crear/unirse/archivar, tareas entregadas…).
  useEffect(() => {
    api.courses().then(setCourses).catch(() => setCourses([]))
    api.todo().then(t => setTodoCount(t.length)).catch(() => setTodoCount(0))
    setDrawer(false)
  }, [loc.pathname])

  const openPalette = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))

  return (
    <div className="app">
      <a href="#contenido" className="skip">Saltar al contenido</a>
      <header className="topbar">
        <button className="tb menu-btn" onClick={() => setDrawer(d => !d)} aria-label="Abrir menú"><Menu size={20} /></button>
        <div className="brand"><span className="brand-mark"><Logo /></span><span className="name">KlassRoom</span></div>
        <button className="tb-search" onClick={openPalette} aria-label="Buscar o ejecutar un comando">
          <Search size={15} /><span className="label">Buscar cursos y acciones</span><kbd>Ctrl K</kbd>
        </button>
        <span style={{ width: 0 }} />
        <button className="tb" onClick={toggle} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} title="Cambiar tema">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <NotificationBell />
        <div className="menu-wrap" ref={menuRef}>
          <button className="tb" onClick={() => setMenu(m => !m)} aria-label="Cuenta" aria-expanded={menu}>{user && <Avatar name={user.name} size="sm" />}</button>
          {menu && user && (
            <div className="dropdown narrow" style={{ padding: 8 }}>
              <div className="row nowrap" style={{ padding: 8 }}>
                <Avatar name={user.name} size="lg" />
                <div style={{ minWidth: 0 }}><strong>{user.name}</strong><div className="muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</div><span className="badge" style={{ marginTop: 4 }}>{teacher ? 'Profesor' : 'Alumno'}</span></div>
              </div>
              <button className="menu-item" onClick={() => { setMenu(false); nav('/settings') }}><SettingsIcon size={15} />Ajustes</button>
              <button className="menu-item" onClick={logout}><LogOut size={15} />Cerrar sesión</button>
            </div>
          )}
        </div>
      </header>

      <div className={`sidenav${drawer ? ' open' : ''}`}>
        <nav className="rail" aria-label="Navegación principal">
          <RailLink to="/" end icon={<House size={20} />} label="Inicio" />
          <RailLink to="/messages" icon={<MessageSquare size={20} />} label="Mensajes" badge={dmUnread} />
          <RailLink to="/calendar" icon={<CalendarDays size={20} />} label="Calendario" />
          <RailLink to="/todo" icon={<CircleCheck size={20} />} label={teacher ? 'Calificar' : 'Pendientes'} badge={todoCount} />
          <RailLink to="/archived" icon={<Archive size={20} />} label="Archivo" />
        </nav>
        <aside className="panel" aria-label="Mis cursos">
          <div className="panel-head">
            <span>Cursos</span>
            <button className="ghost icon small" onClick={() => nav('/?nuevo=1')} aria-label={teacher ? 'Crear curso' : 'Unirse a un curso'} title={teacher ? 'Crear curso' : 'Unirse a un curso'}><Plus size={16} /></button>
          </div>
          {courses.map(c => (
            <NavLink key={c.id} to={`/courses/${c.id}`} className="nav-link" title={c.title}>
              <CourseAvatar title={c.title} color={c.color} /><span className="grow">{c.title}</span>
            </NavLink>
          ))}
          {courses.length === 0 && <span className="faint" style={{ padding: '4px 8px', fontSize: 13 }}>{teacher ? 'Crea tu primer curso con +' : 'Únete a un curso con +'}</span>}
        </aside>
      </div>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}

      {!online && <div className="offline" role="alert"><WifiOff size={14} style={{ verticalAlign: -2, marginRight: 6 }} />Sin conexión. Reconectando…</div>}
      <div className="main-scroll"><main className="main" id="contenido" tabIndex={-1}><ErrorBoundary key={loc.pathname}><Outlet /></ErrorBoundary></main></div>
      <CommandPalette />
      {help && <ShortcutsModal onClose={() => setHelp(false)} />}
    </div>
  )
}
