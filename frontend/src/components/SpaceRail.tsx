import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Plus, Settings as SettingsIcon } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useNewCourse } from './NewCourse'
import { Avatar, useDismiss } from './ui'

/**
 * Rail de espacios (64 px). KlassRoom tiene un único espacio (la organización del usuario), así que muestra su tile,
 * el botón "+" (crear curso / unirse a un curso) y la cuenta con su presencia.
 * TODO: conectar con la lista de academias/espacios cuando exista el concepto de organización.
 */
export default function SpaceRail({ connected }: { connected: boolean }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [menu, setMenu] = useState(false)
  const close = useCallback(() => setMenu(false), [])
  const ref = useDismiss<HTMLDivElement>(menu, close)
  const teacher = user?.role === 'TEACHER'
  const newCourse = useNewCourse()

  return (
    <nav className="rail" aria-label="Espacios">
      <Link to="/" className="space active" aria-label="KlassRoom, inicio" aria-current="page" title="KlassRoom">K</Link>
      <hr className="rail-sep" />
      <button className="space add tip" data-tip={teacher ? 'Crear curso' : 'Unirse a un curso'} onClick={newCourse} aria-label={teacher ? 'Crear curso' : 'Unirse a un curso'}>
        <Plus size={18} aria-hidden="true" />
      </button>
      <span className="spacer" />
      <div className="menu-wrap" ref={ref}>
        <button className="me-btn" onClick={() => setMenu(m => !m)} aria-expanded={menu} aria-haspopup="menu">
          <span className="sr-only">Cuenta de {user?.name}</span>
          {user && <Avatar name={user.name} userId={user.id} size="lg" presence={connected ? 'online' : 'off'} />}
        </button>
        {menu && user && (
          <div className="dropdown narrow" role="menu" style={{ left: 'calc(100% + 8px)', right: 'auto', top: 'auto', bottom: 0, padding: 4 }}>
            <div className="row nowrap" style={{ padding: 10 }}>
              <Avatar name={user.name} userId={user.id} size="lg" />
              <div style={{ minWidth: 0 }}><strong>{user.name}</strong><div className="muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</div><span className="badge" style={{ marginTop: 4 }}>{teacher ? 'Profesor' : 'Alumno'}</span></div>
            </div>
            <button className="menu-item" role="menuitem" onClick={() => { setMenu(false); nav('/settings') }}><SettingsIcon size={15} aria-hidden="true" />Ajustes</button>
            <button className="menu-item" role="menuitem" onClick={logout}><LogOut size={15} aria-hidden="true" />Cerrar sesión</button>
          </div>
        )}
      </div>
    </nav>
  )
}
