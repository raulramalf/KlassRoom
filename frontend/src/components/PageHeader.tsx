import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

export interface Crumb { label: string; to?: string }

/** Migas de pan: ubican al usuario y permiten subir de nivel. La última es la página actual. */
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

/** Cabecera estándar de página: regla superior, migas, sobretítulo, título (h1) y acciones. */
export function PageHeader({ crumbs, eyebrow, title, description, actions }: {
  crumbs?: Crumb[]; eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode
}) {
  return (
    <header className="page-header">
      {crumbs && <Crumbs items={crumbs} />}
      <div className="ph-row">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {description && <p className="ph-desc">{description}</p>}
        </div>
        {actions && <div className="ph-actions">{actions}</div>}
      </div>
    </header>
  )
}
