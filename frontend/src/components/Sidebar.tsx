import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Archive, CalendarDays, ChevronDown, CircleCheck, Compass, House, LogOut, MessageSquare, PanelLeftClose, Plus, Search, Settings as SettingsIcon } from 'lucide-react'
import type { Conversation, Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { SIDEBAR_MAX, SIDEBAR_MIN, useSectionOpen } from '../lib/shellState'
import { useNewCourse } from './NewCourse'
import { Avatar, useDismiss } from './ui'

interface Props {
  width: number
  onResize: (n: number) => void
  onDrag: (dragging: boolean) => void
  onCollapse: () => void
  courses: Course[]
  coursesLoaded: boolean
  todoCount: number
  dmUnread: number
  conversations: Conversation[]
  online: Set<number>
  onSearch: () => void
  onHelp: () => void
}

/** Posición de un elemento respecto a la barra lateral, a partir del layout (no del bounding box: inmune a transformaciones). */
function offsetIn(el: HTMLElement, root: HTMLElement) {
  let x = 0, y = 0
  let cur: HTMLElement | null = el
  while (cur && cur !== root) { x += cur.offsetLeft; y += cur.offsetTop; cur = cur.offsetParent as HTMLElement | null }
  return cur === root ? { x, y } : null
}

/**
 * Indicador activo que VIAJA de un enlace a otro (en vez de apagarse en uno y encenderse en otro).
 * Es un único elemento situado bajo los enlaces; el estado activo de cada enlace pasa a ser transparente cuando funciona.
 */
function useActiveGlide(nav: RefObject<HTMLElement>, glide: RefObject<HTMLElement>, deps: unknown[]) {
  const loc = useLocation()
  const lastPath = useRef(loc.pathname)
  const lastTarget = useRef('')
  const place = useCallback((animate: boolean) => {
    const n = nav.current, g = glide.current
    if (!n || !g) return
    const a = n.querySelector<HTMLElement>('.nav-link.active')
    const pos = a ? offsetIn(a, n) : null
    if (!a || !pos) { g.classList.remove('on'); n.classList.remove('has-glide'); return }
    const sc = a.closest<HTMLElement>('.side-scroll')
    let y = pos.y, clip = ''
    if (sc) {
      y -= sc.scrollTop
      const top = Math.max(0, sc.offsetTop - y), bottom = Math.max(0, y + a.offsetHeight - (sc.offsetTop + sc.clientHeight))
      if (top || bottom) clip = `inset(${top}px 0 ${bottom}px 0 round 10px)`
    }
    // Mismo destino que el anterior: no tocar nada (así un recálculo por tamaño/scroll no interrumpe un viaje en curso).
    const target = `${pos.x}|${y}|${a.offsetWidth}|${a.offsetHeight}|${clip}`
    if (target === lastTarget.current && g.classList.contains('on')) return
    lastTarget.current = target
    const wasOn = g.classList.contains('on')
    g.classList.toggle('still', !animate || !wasOn)
    g.style.clipPath = clip
    g.style.transform = `translate3d(${pos.x}px, ${y}px, 0)`
    g.style.width = `${a.offsetWidth}px`
    g.style.height = `${a.offsetHeight}px`
    g.classList.add('on'); n.classList.add('has-glide')
  }, [nav, glide])

  // Cambio de ruta (o de lista de enlaces): el indicador viaja. Cualquier otro motivo (scroll, tamaño): se recoloca sin viaje.
  useLayoutEffect(() => {
    const routeChanged = lastPath.current !== loc.pathname
    lastPath.current = loc.pathname
    place(routeChanged)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.pathname, place, ...deps])

  useEffect(() => {
    const n = nav.current
    if (!n) return
    const sc = n.querySelector<HTMLElement>('.side-scroll')
    const again = () => place(false)
    const ro = new ResizeObserver(again)
    ro.observe(n); if (sc) ro.observe(sc)
    sc?.addEventListener('scroll', again, { passive: true })
    window.addEventListener('resize', again)
    document.fonts?.ready.then(again).catch(() => {})
    return () => { ro.disconnect(); sc?.removeEventListener('scroll', again); window.removeEventListener('resize', again) }
  }, [nav, place])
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
export default function Sidebar({ width, onResize, onDrag, onCollapse, courses, coursesLoaded, todoCount, dmUnread, conversations, online, onSearch, onHelp }: Props) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const teacher = user?.role === 'TEACHER'
  const newCourse = useNewCourse()
  const navRef = useRef<HTMLElement>(null)
  const glideRef = useRef<HTMLSpanElement>(null)
  const [menu, setMenu] = useState(false)
  const closeMenu = useCallback(() => setMenu(false), [])
  const menuRef = useDismiss<HTMLDivElement>(menu, closeMenu)
  const [drag, setDrag] = useState(false)
  const startX = useRef(0)
  const startW = useRef(width)

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    startX.current = e.clientX; startW.current = width; setDrag(true); onDrag(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const endDrag = () => { setDrag(false); onDrag(false) }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => { if (drag) onResize(startW.current + e.clientX - startX.current) }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); onResize(width - 16) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onResize(width + 16) }
    else if (e.key === 'Home') { e.preventDefault(); onResize(SIDEBAR_MIN) }
    else if (e.key === 'End') { e.preventDefault(); onResize(SIDEBAR_MAX) }
  }

  // Cursos que acaban de aparecer (crear / unirse): entran con animación. Los de la carga inicial no.
  const [seen, setSeen] = useState<Set<number> | null>(null)
  const [freshIds, setFreshIds] = useState<number[]>([])
  if (coursesLoaded && seen === null) setSeen(new Set(courses.map(c => c.id)))
  else if (seen) {
    const added = courses.filter(c => !seen.has(c.id)).map(c => c.id)
    if (added.length) { setSeen(new Set([...seen, ...added])); setFreshIds(added) }
  }
  useEffect(() => {
    if (freshIds.length === 0) return
    const t = window.setTimeout(() => setFreshIds([]), 2200)
    return () => window.clearTimeout(t)
  }, [freshIds])
  useActiveGlide(navRef, glideRef, [courses.length, conversations.length, width])

  const inbox = conversations.filter(c => c.lastAt || c.unread > 0).slice(0, 6)
  const shown = inbox.length > 0 ? inbox : conversations.slice(0, 4)

  return (
    <nav className="sidenav" aria-label="Principal" ref={navRef}>
      <span className="glide" ref={glideRef} aria-hidden="true" />
      <div className="side-head">
        <div className="menu-wrap" ref={menuRef} style={{ flex: 1 }}>
          <button className="brand-btn" onClick={() => setMenu(m => !m)} aria-expanded={menu} aria-haspopup="menu">KlassRoom<ChevronDown size={15} aria-hidden="true" /></button>
          {menu && (
            <div className="dropdown left narrow" role="menu" style={{ top: 'calc(100% + 4px)', padding: 4 }}>
              <button className="menu-item" role="menuitem" onClick={() => { setMenu(false); nav('/settings') }}><SettingsIcon size={15} aria-hidden="true" />Ajustes</button>
              <button className="menu-item" role="menuitem" onClick={() => { setMenu(false); onHelp() }}>Atajos de teclado</button>
              <button className="menu-item" role="menuitem" onClick={logout}><LogOut size={15} aria-hidden="true" />Cerrar sesión</button>
            </div>
          )}
        </div>
        <button className="side-collapse" title="Ocultar panel (Ctrl+\)" onClick={onCollapse} aria-label="Ocultar panel de cursos"><PanelLeftClose size={16} aria-hidden="true" /></button>
      </div>

      <button className="side-search" onClick={onSearch}><Search size={14} aria-hidden="true" /><span>Buscar</span><kbd aria-hidden="true" style={{ marginLeft: 'auto' }}>Ctrl K</kbd></button>

      <div className="side-scroll">
        <ul className="nav-list" aria-label="Navegación">
          <Item to="/" end icon={<House size={16} aria-hidden="true" />}>Inicio</Item>
          <Item to="/explore" icon={<Compass size={16} aria-hidden="true" />}>Explorar</Item>
          <Item to="/calendar" icon={<CalendarDays size={16} aria-hidden="true" />}>Calendario</Item>
          <Item to="/todo" icon={<CircleCheck size={16} aria-hidden="true" />} count={todoCount} countLabel={teacher ? 'por calificar' : 'pendientes'} unread={todoCount > 0}>{teacher ? 'Por calificar' : 'Pendientes'}</Item>
        </ul>

        <Section id="cursos" title="Mis cursos" onAdd={newCourse} addLabel={teacher ? 'Crear curso' : 'Unirse a un curso'}>
          <ul className="nav-list" aria-label="Mis cursos">
            {courses.map(c => (
              <li key={c.id} className={freshIds.includes(c.id) ? 'fresh' : undefined}>
                <NavLink to={`/courses/${c.id}`} className="nav-link" title={c.title}>
                  <span className="hash" aria-hidden="true">#</span><span className="grow">{c.title}</span>
                  <span className="cdot" style={{ background: c.color }} aria-hidden="true" />
                </NavLink>
              </li>
            ))}
            <li>
              <button className="nav-link add-row" onClick={newCourse}><span className="plus" aria-hidden="true"><Plus size={13} /></span>{teacher ? 'Crear un curso' : 'Unirse a un curso'}</button>
            </li>
          </ul>
        </Section>

        {/* TODO: conectar con "Grupos de estudio" cuando exista la funcionalidad (hoy no hay grupos en la aplicación). */}

        <Section id="mensajes" title="Mensajes">
          <ul className="nav-list" aria-label="Mensajes directos">
            {shown.map(c => (
              <li key={c.user.id}>
                <NavLink to={`/messages/${c.user.id}`} className={`nav-link${c.unread > 0 ? ' unread' : ''}`}>
                  <Avatar name={c.user.name} userId={c.user.id} size="sm" presence={online.has(c.user.id) ? 'online' : 'off'} />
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
        tabIndex={0} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={onKey} />
    </nav>
  )
}

// Enlace de utilidad usado por el pie móvil.
export const HomeLink = Link
