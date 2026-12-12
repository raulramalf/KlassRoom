import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { usePublishCrumbs, type Crumb } from '../lib/breadcrumbs'
import { Avatar } from './ui'

export type { Crumb }
export interface Member { id?: number; name: string; online?: boolean }

/** Migas de pan en línea (para los casos en que una página las necesite fuera de la barra superior). */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Migas de pan" className="crumbs">
      <ol>
        {items.map((c, i) => {
          const last = i === items.length - 1
          return <li key={i}>{c.to && !last ? <Link to={c.to}>{c.label}</Link> : <span aria-current={last ? 'page' : undefined}>{c.label}</span>}</li>
        })}
      </ol>
    </nav>
  )
}

interface Props {
  crumbs?: Crumb[]
  eyebrow?: ReactNode
  title: string
  description?: ReactNode
  /** Icono o símbolo a la izquierda del título (por ejemplo "#" para canales). */
  icon?: ReactNode
  members?: Member[]
  membersLabel?: string
  actions?: ReactNode
  /** Imagen o banda decorativa entre las migas y el título (portada de curso). */
  banner?: ReactNode
}

/** Cabecera de contexto del panel principal: título, descripción corta, miembros y acciones. */
export function ContextHeader({ crumbs, eyebrow, title, description, icon, members, membersLabel, actions, banner }: Props) {
  usePublishCrumbs(crumbs)
  const shown = (members ?? []).slice(0, 5)
  const online = (members ?? []).filter(m => m.online).length
  return (
    <header className="ctx-head">
      {banner}
      <div className="ctx-row">
        <div style={{ minWidth: 0 }}>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <div className="ctx-title">{icon && <span className="hash-big" aria-hidden="true">{icon}</span>}<h1>{title}</h1></div>
          {description && <p className="ctx-desc">{description}</p>}
          {shown.length > 0 && (
            <div className="ctx-members">
              <span className="stack-avatars" aria-hidden="true">{shown.map(m => <Avatar key={m.name} name={m.name} userId={m.id} size="sm" presence={m.online ? 'online' : undefined} />)}</span>
              <span>{membersLabel ?? `${members!.length} miembros`}{online > 0 ? ` · ${online} en línea` : ''}</span>
            </div>
          )}
        </div>
        {actions && <div className="ctx-actions">{actions}</div>}
      </div>
    </header>
  )
}

/** Compatibilidad con las pantallas existentes: misma API, nueva presentación. */
export function PageHeader(props: Omit<Props, 'icon' | 'members' | 'membersLabel'>) {
  return <ContextHeader {...props} />
}
