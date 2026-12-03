import { ChevronLeft, ChevronRight, CircleHelp, Menu, Moon, Orbit, PanelLeft, Search, Sun, Wifi, WifiOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useMotion } from '../lib/motion'
import { useTheme } from '../lib/theme'
import NotificationBell from './NotificationBell'

interface Props { connected: boolean; sidebarCollapsed: boolean; onToggleSidebar: () => void; onToggleDrawer: () => void; drawerOpen: boolean; onSearch: () => void; onHelp: () => void }

/** Barra superior de 40 px: historial, búsqueda central (Ctrl/Cmd+K), ayuda, estado, avisos y tema. */
export default function Topbar({ connected, sidebarCollapsed, onToggleSidebar, onToggleDrawer, drawerOpen, onSearch, onHelp }: Props) {
  const nav = useNavigate()
  const { theme, toggle } = useTheme()
  const { full, toggle: toggleMotion } = useMotion()
  return (
    <header className="topbar">
      <div className="topbar-side">
        <button className="tb menu-trigger" onClick={onToggleDrawer} aria-label="Menú de navegación" aria-expanded={drawerOpen}><Menu size={18} aria-hidden="true" /></button>
        <button className="tb tip hide-mobile" data-tip={sidebarCollapsed ? 'Mostrar barra lateral' : 'Ocultar barra lateral'} onClick={onToggleSidebar} aria-label={sidebarCollapsed ? 'Mostrar barra lateral' : 'Ocultar barra lateral'} aria-pressed={sidebarCollapsed}><PanelLeft size={16} aria-hidden="true" /></button>
        <button className="tb tip hide-mobile" data-tip="Atrás (Ctrl+[)" onClick={() => nav(-1)} aria-label="Atrás"><ChevronLeft size={17} aria-hidden="true" /></button>
        <button className="tb tip hide-mobile" data-tip="Adelante (Ctrl+])" onClick={() => nav(1)} aria-label="Adelante"><ChevronRight size={17} aria-hidden="true" /></button>
      </div>
      <button className="tb-search" onClick={onSearch}>
        <Search size={14} aria-hidden="true" /><span className="label">Buscar cursos, tareas y personas</span><kbd aria-hidden="true">Ctrl K</kbd>
      </button>
      <span className="grow" />
      <span className="conn" role="status">{connected ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}<span>{connected ? 'Conectado' : 'Sin conexión'}</span></span>
      <button className="tb tip" data-tip="Atajos de teclado (?)" onClick={onHelp} aria-label="Ayuda y atajos de teclado"><CircleHelp size={17} aria-hidden="true" /></button>
      <button className="tb tip" data-tip={full ? 'Reducir movimiento' : 'Activar movimiento'} onClick={toggleMotion} aria-label="Reducir movimiento" aria-pressed={!full}><Orbit size={17} aria-hidden="true" /></button>
      <button className="tb tip" data-tip="Cambiar tema" onClick={toggle} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>{theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}</button>
      <NotificationBell />
    </header>
  )
}
