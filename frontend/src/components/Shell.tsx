import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useSessionConnection } from '../lib/chat'
import { AvatarsProvider } from '../lib/avatars'
import { BreadcrumbsProvider } from '../lib/breadcrumbs'
import { RightPanelProvider, useRightPanel } from '../lib/rightPanel'
import { useSidebarState } from '../lib/shellState'
import { useWorkspaceData } from '../lib/workspace'
import BottomNav from './BottomNav'
import CommandPalette from './CommandPalette'
import ErrorBoundary from './ErrorBoundary'
import { NewCourseProvider } from './NewCourse'
import RightPanel from './RightPanel'
import { ShortcutsModal, useShortcuts } from './Shortcuts'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

// La entrada "ensamblada" solo ocurre una vez por carga de la aplicación (no en cada navegación ni al volver a montar).
let booted = false

/** AppShell: barra lateral · barra superior · contenido · panel derecho contextual. */
function AppShell() {
  const { user } = useAuth()
  const loc = useLocation()
  const panel = useRightPanel()
  const side = useSidebarState()
  const data = useWorkspaceData()
  const [drawer, setDrawer] = useState(false)
  // Cajón móvil: Esc lo cierra y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    if (!drawer) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); document.querySelector<HTMLElement>('.menu-trigger')?.focus() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawer])
  const [boot] = useState(() => { const first = !booted; booted = true; return first })
  // Tipo de navegación para coreografiar la entrada: boot (primera) · section (otro curso/sección) · tab (otra pestaña del mismo sitio)
  const section = loc.pathname.split('/').slice(0, 3).join('/')
  const prevSection = useRef<string | null>(null)
  const navKind = prevSection.current === null ? 'boot' : prevSection.current === section ? 'tab' : 'section'
  useEffect(() => { prevSection.current = section }, [section])
  const [online, setOnline] = useState(navigator.onLine)
  const [connected, setConnected] = useState(false)
  const [help, setHelp] = useState(false)
  const openHelp = useCallback(() => setHelp(true), [])
  const openPalette = useCallback(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true })), [])
  useShortcuts(openHelp, { toggleSidebar: side.toggle })
  useSessionConnection(user?.id, () => { api.dmUnread().then(r => data.setDmUnread(r.count)).catch(() => {}) }, setConnected)

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  // Al navegar se cierra el drawer móvil; el panel derecho se cierra si su contenido ya no aplica.
  useEffect(() => { setDrawer(false) }, [loc.pathname])
  useEffect(() => { if (panel.isOpen) panel.close() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [loc.pathname])

  return (
    <div className="app" data-panel={panel.isOpen ? 'open' : 'closed'} data-sidebar={side.collapsed ? 'collapsed' : 'open'} data-drawer={drawer ? 'open' : 'closed'}
      data-boot={boot ? '' : undefined}>
      <a href="#contenido" className="skip">Saltar al contenido</a>
      <Sidebar collapsed={side.collapsed} courses={data.courses} coursesLoaded={data.loaded} todoCount={data.todoCount} dmUnread={data.dmUnread} />
      <Topbar connected={connected && online} sidebarCollapsed={side.collapsed} onToggleSidebar={side.toggle} onToggleDrawer={() => setDrawer(d => !d)} drawerOpen={drawer} onSearch={openPalette} onHelp={openHelp} />
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
      {!online && <div className="offline" role="alert"><WifiOff size={14} style={{ verticalAlign: -2, marginRight: 6 }} aria-hidden="true" />Sin conexión. Reconectando…</div>}
      <div className="main-scroll"><main className="main" id="contenido" tabIndex={-1} data-nav={navKind}><ErrorBoundary key={loc.pathname}><Outlet /></ErrorBoundary></main></div>
      <RightPanel />
      <BottomNav onMenu={() => setDrawer(true)} unread={data.dmUnread} />
      <CommandPalette />
      {help && <ShortcutsModal onClose={() => setHelp(false)} />}
    </div>
  )
}

export default function Shell() {
  return <AvatarsProvider><BreadcrumbsProvider><RightPanelProvider><NewCourseProvider><AppShell /></NewCourseProvider></RightPanelProvider></BreadcrumbsProvider></AvatarsProvider>
}
