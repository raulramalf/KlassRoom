import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, CircleHelp, Keyboard, LogOut, Settings, Wifi, WifiOff } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Avatar, useDismiss } from './ui'

const ROLE: Record<string, string> = { TEACHER: 'Profesor', STUDENT: 'Alumno', ADMIN: 'Administrador' }

/** Centro de ayuda: atajos de teclado y preguntas frecuentes. */
export function HelpMenu({ onShortcuts }: { onShortcuts: () => void }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)
  const nav = useNavigate()
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="tb" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Centro de ayuda"><CircleHelp size={18} aria-hidden="true" /></button>
      {open && (
        <div className="dropdown narrow" role="menu" style={{ padding: 6 }}>
          <div className="menu-title">Centro de ayuda</div>
          <button className="menu-item" role="menuitem" onClick={() => { close(); nav('/ayuda') }}><BookOpen size={15} aria-hidden="true" />Preguntas frecuentes</button>
          <button className="menu-item" role="menuitem" onClick={() => { close(); onShortcuts() }}><Keyboard size={15} aria-hidden="true" />Atajos de teclado<kbd style={{ marginLeft: 'auto' }}>?</kbd></button>
        </div>
      )}
    </div>
  )
}

/** Avatar de la persona con su menú: perfil y ajustes, estado de conexión y cierre de sesión. */
export function ProfileMenu({ connected }: { connected: boolean }) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)
  if (!user) return null
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="me-btn" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu">
        <span className="sr-only">Cuenta de {user.name}</span>
        <Avatar name={user.name} userId={user.id} presence={connected ? 'online' : 'off'} />
      </button>
      {open && (
        <div className="dropdown narrow" role="menu" style={{ padding: 6, width: 270 }}>
          <div className="profile-card">
            <Avatar name={user.name} userId={user.id} size="lg" />
            <div className="who"><strong>{user.name}</strong><span>{user.email}</span><span className="badge brand" style={{ marginTop: 4, justifySelf: 'start' }}>{ROLE[user.role] ?? user.role}</span></div>
          </div>
          <hr className="rule" style={{ margin: '4px 0' }} />
          <Link className="menu-item btn" role="menuitem" to="/settings" onClick={close}><Settings size={15} aria-hidden="true" />Perfil y ajustes</Link>
          <div className="menu-status" role="status">{connected ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}{connected ? 'Conectado en tiempo real' : 'Sin conexión en tiempo real'}</div>
          <hr className="rule" style={{ margin: '4px 0' }} />
          <button className="menu-item" role="menuitem" onClick={logout}><LogOut size={15} aria-hidden="true" />Cerrar sesión</button>
        </div>
      )}
    </div>
  )
}
