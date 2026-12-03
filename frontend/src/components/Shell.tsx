import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useSessionConnection } from '../lib/chat'
import { RightPanelProvider, useRightPanel } from '../lib/rightPanel'
import { useSidebarState } from '../lib/shellState'
import { useWorkspaceData } from '../lib/workspace'
import BottomNav from './BottomNav'
import CommandPalette from './CommandPalette'
import ErrorBoundary from './ErrorBoundary'
import RightPanel from './RightPanel'
import { ShortcutsModal, useShortcuts } from './Shortcuts'
import Sidebar from './Sidebar'
import SpaceRail from './SpaceRail'
import Topbar from './Topbar'

/** AppShell: topbar · rail de espacios · barra lateral · panel principal · panel derecho contextual. */
function AppShell() {
  const { user } = useAuth()
  const loc = useLocation()
  const panel = useRightPanel()
  const side = useSidebarState()
  const data = useWorkspaceData()
  const [drawer, setDrawer] = useState(false)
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
      style={{ ['--sidebar-w' as string]: side.collapsed ? '0px' : `${side.width}px` }}>
      <a href="#contenido" className="skip">Saltar al contenido</a>
      <Topbar connected={connected && online} sidebarCollapsed={side.collapsed} onToggleSidebar={side.toggle} onToggleDrawer={() => setDrawer(d => !d)} drawerOpen={drawer} onSearch={openPalette} onHelp={openHelp} />
      <SpaceRail connected={connected && online} />
      <Sidebar width={side.width} onResize={side.setWidth} courses={data.courses} todoCount={data.todoCount} dmUnread={data.dmUnread} conversations={data.conversations} online={data.online} onSearch={openPalette} onHelp={openHelp} />
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
      {!online && <div className="offline" role="alert"><WifiOff size={14} style={{ verticalAlign: -2, marginRight: 6 }} aria-hidden="true" />Sin conexión. Reconectando…</div>}
      <div className="main-scroll"><main className="main" id="contenido" tabIndex={-1}><ErrorBoundary key={loc.pathname}><Outlet /></ErrorBoundary></main></div>
      <RightPanel />
      <BottomNav onCourses={() => setDrawer(true)} unread={data.dmUnread} />
      <CommandPalette />
      {help && <ShortcutsModal onClose={() => setHelp(false)} />}
    </div>
  )
}

export default function Shell() {
  return <RightPanelProvider><AppShell /></RightPanelProvider>
}
