import { Link } from 'react-router-dom'
import { Menu, Moon, PanelLeft, Search, Sun } from 'lucide-react'
import { useCrumbs } from '../lib/breadcrumbs'
import { useTheme } from '../lib/theme'
import NotificationBell from './NotificationBell'
import Tooltip from './Tooltip'
import { HelpMenu, ProfileMenu } from './TopbarMenus'

interface Props { connected: boolean; sidebarCollapsed: boolean; onToggleSidebar: () => void; onToggleDrawer: () => void; drawerOpen: boolean; onSearch: () => void; onHelp: () => void }

/** Barra superior: migas de pan, búsqueda global (Ctrl/Cmd+K), ayuda, tema, notificaciones y perfil. */
export default function Topbar({ connected, sidebarCollapsed, onToggleSidebar, onToggleDrawer, drawerOpen, onSearch, onHelp }: Props) {
  const crumbs = useCrumbs()
  const { theme, toggle } = useTheme()
  const label = sidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'
  return (
    <header className="topbar">
      <div className="tb-left">
        <button className="tb menu-trigger" onClick={onToggleDrawer} aria-label="Menú de navegación" aria-expanded={drawerOpen}><Menu size={19} aria-hidden="true" /></button>
        <Tooltip label={`${label} (Ctrl+\\)`} side="bottom">
          <button className="tb hide-mobile" onClick={onToggleSidebar} aria-label={label} aria-pressed={sidebarCollapsed}><PanelLeft size={18} aria-hidden="true" /></button>
        </Tooltip>
        {crumbs.length > 0 && (
          <nav aria-label="Migas de pan" className="tb-crumbs">
            <ol>
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1
                return <li key={i}>{c.to && !last ? <Link to={c.to}>{c.label}</Link> : <span aria-current={last ? 'page' : undefined}>{c.label}</span>}</li>
              })}
            </ol>
          </nav>
        )}
      </div>
      <button className="tb-search" onClick={onSearch}>
        <Search size={16} aria-hidden="true" /><span className="label">Buscar clases, tareas y personas</span><kbd aria-hidden="true">Ctrl K</kbd>
      </button>
      <div className="tb-right">
        <HelpMenu onShortcuts={onHelp} />
        <Tooltip label={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'} side="bottom">
          <button className="tb" onClick={toggle} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>{theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</button>
        </Tooltip>
        <NotificationBell />
        <ProfileMenu connected={connected} />
      </div>
    </header>
  )
}
