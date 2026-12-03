import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Archive, CalendarDays, ChevronDown, CircleCheck, Compass, House, LogOut, MessageSquare, Plus, Search, Settings as SettingsIcon } from 'lucide-react'
import type { Conversation, Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { SIDEBAR_MAX, SIDEBAR_MIN, useSectionOpen } from '../lib/shellState'
import { Avatar, useDismiss } from './ui'

interface Props {
  width: number
  onResize: (n: number) => void
  courses: Course[]
  todoCount: number
  dmUnread: number
  conversations: Conversation[]
  online: Set<number>
  onSearch: () => void
  onHelp: () => void
}

function Item({ to, end, icon, children, count, countLabel, unread }: { to: string; end?: boolean; icon: ReactNode; children: ReactNode; count?: number; countLabel?: string; unread?: boolean }) {
  return (
    <li>
      <NavLink to={to} end={end} className={`nav-link${unread ? ' unread' : ''}`}>
        {icon}<span className="grow">{children}</span>
        {count ? <span className="count">{count > 99 ? '99+' : count}<span className="sr-only"> {countLabel}</span></span> : null}
      </NavLink>
    </li>
  )
}

function Section({ id, title, onAdd, addLabel, children }: { id: string; title: string; onAdd?: () => void; addLabel?: string; children: ReactNode }) {
  const [open, toggle] = useSectionOpen(id)
  return (
    <div className="side-section">
      <div className="side-title">
        <button className="toggle" aria-expanded={open} aria-controls={`sec-${id}`} onClick={toggle}><ChevronDown size={14} aria-hidden="true" />{title}</button>
        {onAdd && <button className="add" onClick={onAdd} aria-label={addLabel} title={addLabel}><Plus size={15} aria-hidden="true" /></button>}
      </div>
      {open && <div id={`sec-${id}`}>{children}</div>}
    </div>
  )
}

/** Barra lateral (200–360 px, redimensionable): navegación, cursos como canales, mensajes con presencia. */
export default function Sidebar({ width, onResize, courses, todoCount, dmUnread, conversations, online, onSearch, onHelp }: Props) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const teacher = user?.role === 'TEACHER'
  const [menu, setMenu] = useState(false)
  const closeMenu = useCallback(() => setMenu(false), [])
  const menuRef = useDismiss<HTMLDivElement>(menu, closeMenu)
  const [drag, setDrag] = useState(false)
  const startX = useRef(0)
  const startW = useRef(width)

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    startX.current = e.clientX; startW.current = width; setDrag(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => { if (drag) onResize(startW.current + e.clientX - startX.current) }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); onResize(width - 16) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onResize(width + 16) }
    else if (e.key === 'Home') { e.preventDefault(); onResize(SIDEBAR_MIN) }
    else if (e.key === 'End') { e.preventDefault(); onResize(SIDEBAR_MAX) }
  }

  const inbox = conversations.filter(c => c.lastAt || c.unread > 0).slice(0, 6)
  const shown = inbox.length > 0 ? inbox : conversations.slice(0, 4)

  return (
    <nav className="sidenav" aria-label="Principal">
      <div className="side-head">
        <div className="menu-wrap" ref={menuRef} style={{ flex: 1 }}>
          <button onClick={() => setMenu(m => !m)} aria-expanded={menu} aria-haspopup="menu">KlassRoom<ChevronDown size={15} aria-hidden="true" /></button>
          {menu && (
            <div className="dropdown left narrow" role="menu" style={{ top: 'calc(100% + 4px)', padding: 4 }}>
              <button className="menu-item" role="menuitem" onClick={() => { setMenu(false); nav('/settings') }}><SettingsIcon size={15} aria-hidden="true" />Ajustes</button>
              <button className="menu-item" role="menuitem" onClick={() => { setMenu(false); onHelp() }}>Atajos de teclado</button>
              <button className="menu-item" role="menuitem" onClick={logout}><LogOut size={15} aria-hidden="true" />Cerrar sesión</button>
            </div>
          )}
        </div>
      </div>

      <button className="side-search" onClick={onSearch}><Search size={14} aria-hidden="true" /><span>Buscar</span><kbd aria-hidden="true" style={{ marginLeft: 'auto' }}>Ctrl K</kbd></button>

      <div className="side-scroll">
        <ul className="nav-list" aria-label="Navegación">
          <Item to="/" end icon={<House size={16} aria-hidden="true" />}>Inicio</Item>
          <Item to="/explore" icon={<Compass size={16} aria-hidden="true" />}>Explorar</Item>
          <Item to="/calendar" icon={<CalendarDays size={16} aria-hidden="true" />}>Calendario</Item>
          <Item to="/todo" icon={<CircleCheck size={16} aria-hidden="true" />} count={todoCount} countLabel={teacher ? 'por calificar' : 'pendientes'} unread={todoCount > 0}>{teacher ? 'Por calificar' : 'Pendientes'}</Item>
        </ul>

        <Section id="cursos" title="Mis cursos" onAdd={() => nav('/?nuevo=1')} addLabel={teacher ? 'Crear curso' : 'Unirse a un curso'}>
          <ul className="nav-list" aria-label="Mis cursos">
            {courses.map(c => (
              <li key={c.id}>
                <NavLink to={`/courses/${c.id}`} className="nav-link" title={c.title}>
                  <span className="hash" aria-hidden="true">#</span><span className="grow">{c.title}</span>
                  <span className="cdot" style={{ background: c.color }} aria-hidden="true" />
                </NavLink>
              </li>
            ))}
            {courses.length === 0 && <li style={{ padding: '4px 8px', fontSize: 13, color: 'var(--side-muted)' }}>{teacher ? 'Crea tu primer curso con +' : 'Únete a un curso con +'}</li>}
          </ul>
        </Section>

        {/* TODO: conectar con "Grupos de estudio" cuando exista la funcionalidad (hoy no hay grupos en la aplicación). */}

        <Section id="mensajes" title="Mensajes">
          <ul className="nav-list" aria-label="Mensajes directos">
            {shown.map(c => (
              <li key={c.user.id}>
                <NavLink to={`/messages/${c.user.id}`} className={`nav-link${c.unread > 0 ? ' unread' : ''}`}>
                  <Avatar name={c.user.name} size="sm" presence={online.has(c.user.id) ? 'online' : 'off'} />
                  <span className="grow">{c.user.name}<span className="sr-only">{online.has(c.user.id) ? ', en línea' : ''}</span></span>
                  {c.unread > 0 && <span className="count">{c.unread}<span className="sr-only"> sin leer</span></span>}
                </NavLink>
              </li>
            ))}
            <Item to="/messages" end icon={<MessageSquare size={16} aria-hidden="true" />} count={dmUnread} countLabel="sin leer" unread={dmUnread > 0}>Todos los mensajes</Item>
          </ul>
        </Section>
      </div>

      <div className="side-foot">
        <ul className="nav-list" aria-label="Cuenta">
          <Item to="/archived" icon={<Archive size={16} aria-hidden="true" />}>Archivo</Item>
          <Item to="/settings" icon={<SettingsIcon size={16} aria-hidden="true" />}>Ajustes</Item>
        </ul>
      </div>

      <div className="resizer" role="separator" aria-orientation="vertical" aria-label="Cambiar el ancho de la barra lateral" aria-valuemin={SIDEBAR_MIN} aria-valuemax={SIDEBAR_MAX} aria-valuenow={width}
        tabIndex={0} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => setDrag(false)} onKeyDown={onKey} />
    </nav>
  )
}

// Enlace de utilidad usado por el pie móvil.
export const HomeLink = Link
