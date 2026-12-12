import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { BookOpen, Bell, CalendarDays, ChevronDown, ClipboardList, FolderOpen, GraduationCap, History, House, Megaphone, MessageSquare, Plus, Settings as SettingsIcon, SlidersHorizontal, Star, Users } from 'lucide-react'
import type { Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useSectionOpen } from '../lib/shellState'
import { useNewCourse } from './NewCourse'
import Tooltip from './Tooltip'
import { Avatar, Mark } from './ui'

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


interface ItemProps { to: string; end?: boolean; icon: ReactNode; label: string; collapsed: boolean; count?: number; countLabel?: string; unread?: boolean }

/** Elemento de navegación con icono, etiqueta, contador opcional y tooltip cuando la barra está plegada. */
function Item({ to, end, icon, label, collapsed, count, countLabel, unread }: ItemProps) {
  return (
    <li>
      <Tooltip label={label} disabled={!collapsed}>
        <NavLink to={to} end={end} className={`nav-link${unread ? ' unread' : ''}`} aria-label={collapsed ? label : undefined}>
          {icon}<span className="nav-label">{label}</span>
          {count ? <span className="count">{count > 99 ? '99+' : count}<span className="sr-only"> {countLabel}</span></span> : null}
        </NavLink>
      </Tooltip>
    </li>
  )
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="side-group" role="group" aria-label={title}>
      {title && <h2 className="side-group-title">{title}</h2>}
      <ul className="nav-list">{children}</ul>
    </div>
  )
}

interface Props {
  collapsed: boolean
  courses: Course[]
  coursesLoaded: boolean
  todoCount: number
  dmUnread: number
}

const ROLE: Record<string, string> = { TEACHER: 'Profesor', STUDENT: 'Alumno', ADMIN: 'Administrador' }

/** Barra lateral de navegación: marca, secciones, clases del usuario y perfil. Plegable a una columna de iconos. */
export default function Sidebar({ collapsed, courses, coursesLoaded, todoCount, dmUnread }: Props) {
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const newCourse = useNewCourse()
  const navRef = useRef<HTMLElement>(null)
  const glideRef = useRef<HTMLSpanElement>(null)
  const [classesOpen, toggleClasses] = useSectionOpen('clases')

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
  useActiveGlide(navRef, glideRef, [courses.length, collapsed, classesOpen])

  const icon = (I: typeof House) => <I size={18} aria-hidden="true" />
  if (!user) return null
  const classesLabel = teacher ? 'Mis clases' : 'Mis clases'
  const admin = user.role === 'ADMIN'
  return (
    <nav className="sidenav" aria-label="Principal" ref={navRef}>
      <span className="glide" ref={glideRef} aria-hidden="true" />
      <div className="side-head">
        <Link to="/" className="brand-link" aria-label={collapsed ? 'KlassRoom, ir al panel' : undefined}><Mark /><span className="brand-name">KlassRoom</span></Link>
      </div>

      <div className="side-scroll">
        {admin ? (
          <>
        <Group>
          <Item to="/" end icon={icon(House)} label="Panel" collapsed={collapsed} />
        </Group>
        <Group title="Administración">
          <Item to="/admin/users" icon={icon(Users)} label="Usuarios" collapsed={collapsed} />
          <Item to="/admin/courses" icon={icon(BookOpen)} label="Clases" collapsed={collapsed} />
          <Item to="/admin/audit" icon={icon(History)} label="Actividad" collapsed={collapsed} />
          <Item to="/admin/settings" icon={icon(SlidersHorizontal)} label="Ajustes de la institución" collapsed={collapsed} />
        </Group>
          </>
        ) : (
          <>
        <Group>
          <Item to="/" end icon={icon(House)} label="Panel" collapsed={collapsed} />
          <li>
            <div className="nav-split">
              <Tooltip label={classesLabel} disabled={!collapsed}>
                <NavLink to="/classes" end className="nav-link" aria-label={collapsed ? classesLabel : undefined}>{icon(GraduationCap)}<span className="nav-label">{classesLabel}</span></NavLink>
              </Tooltip>
              {!collapsed && courses.length > 0 && (
                <button className="nav-toggle" aria-expanded={classesOpen} aria-controls="sub-clases" aria-label={classesOpen ? 'Ocultar mis clases' : 'Mostrar mis clases'} onClick={toggleClasses}>
                  <ChevronDown size={15} aria-hidden="true" className="chev" />
                </button>
              )}
            </div>
            {!collapsed && classesOpen && (
              <ul className="sublist" id="sub-clases" aria-label="Mis clases">
                {courses.map(c => (
                  <li key={c.id} className={freshIds.includes(c.id) ? 'fresh' : undefined}>
                    <NavLink to={`/courses/${c.id}`} className="nav-link" title={c.title}>
                      <span className="cdot" style={{ background: c.color }} aria-hidden="true" /><span className="nav-label">{c.title}</span>
                    </NavLink>
                  </li>
                ))}
                <li><button className="nav-link add-row" onClick={newCourse}><span className="plus" aria-hidden="true"><Plus size={13} /></span><span className="nav-label">{teacher ? 'Crear una clase' : 'Unirse a una clase'}</span></button></li>
              </ul>
            )}
          </li>
          <Item to="/calendar" icon={icon(CalendarDays)} label="Calendario" collapsed={collapsed} />
        </Group>

        <Group title="Trabajo">
          <Item to="/assignments" icon={icon(ClipboardList)} label="Tareas" collapsed={collapsed} count={todoCount} countLabel={teacher ? 'por calificar' : 'pendientes'} />
          <Item to="/grades" icon={icon(Star)} label="Calificaciones" collapsed={collapsed} />
          <Item to="/announcements" icon={icon(Megaphone)} label="Anuncios" collapsed={collapsed} />
        </Group>

        <Group title="Comunicación">
          <Item to="/messages" icon={icon(MessageSquare)} label="Mensajes" collapsed={collapsed} count={dmUnread} countLabel="sin leer" unread={dmUnread > 0} />
          <Item to="/resources" icon={icon(FolderOpen)} label="Recursos" collapsed={collapsed} />
          <Item to="/notifications" icon={icon(Bell)} label="Notificaciones" collapsed={collapsed} />
        </Group>
          </>
        )}
      </div>

      <div className="side-foot">
        <ul className="nav-list"><Item to="/settings" icon={icon(SettingsIcon)} label="Ajustes" collapsed={collapsed} /></ul>
        <Tooltip label={`${user.name} · ${ROLE[user.role] ?? user.role}`} disabled={!collapsed}>
          <Link to="/settings" className="side-profile" aria-label={collapsed ? `${user.name}, perfil` : undefined}>
            <Avatar name={user.name} userId={user.id} />
            <span className="who"><strong>{user.name}</strong><small>{ROLE[user.role] ?? user.role}</small></span>
          </Link>
        </Tooltip>
      </div>
    </nav>
  )
}
