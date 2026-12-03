import { Heart, Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CourseAvatar } from './ui'
import { ProgressBar } from './ProgressRing'

/** Datos mínimos que necesita la tarjeta (lo rellenan los cursos reales o los mocks). */
export interface CourseCardData {
  id: string | number
  title: string
  to: string
  color: string
  subtitle?: string
  /** 0–100; si falta no se muestra la barra. */
  progress?: number | null
  progressLabel?: string
  badges?: { label: string; tone?: 'ok' | 'warn' | 'danger' | 'brand' | 'coral' }[]
}

/** Versión compacta: fila con icono, título, progreso y datos (Inicio, panel de cursos). */
export function CourseCardCompact({ course: c }: { course: CourseCardData }) {
  return (
    <div className="ccard compact" data-tilt="3" style={{ ['--course' as string]: c.color }}>
      <CourseAvatar title={c.title} color={c.color} />
      <div className="body">
        <h3><Link to={c.to}>{c.title}</Link></h3>
        {c.subtitle && <span className="faint" style={{ fontSize: 12.5 }}>{c.subtitle}</span>}
        {c.progress != null && <ProgressBar value={c.progress} label={c.progressLabel ?? `Progreso de ${c.title}`} />}
        {c.badges && c.badges.length > 0 && <div className="row" style={{ gap: 4 }}>{c.badges.map(b => <span key={b.label} className={`badge ${b.tone ?? ''}`}>{b.label}</span>)}</div>}
      </div>
    </div>
  )
}

export interface CatalogCardData {
  slug: string
  title: string
  color: string
  category: string
  level: string
  instructor: string
  rating: number
  reviews: number
  duration: string
  members: number
  online: number
  price: number
}

/** Versión expandida: miniatura 16:9, categoría, instructor, valoración, comunidad y precio (Explorar). */
export function CourseCardExpanded({ course: c, favorite, onFavorite }: { course: CatalogCardData; favorite: boolean; onFavorite: () => void }) {
  return (
    <article className="ccard" data-tilt="5" style={{ ['--course' as string]: c.color }}>
      <div className="thumb" aria-hidden="true"><span>{c.title.split(' ').slice(0, 2).map(w => w[0]).join('')}</span></div>
      <button className="fav" onClick={onFavorite} aria-pressed={favorite} aria-label={favorite ? `Quitar ${c.title} de favoritos` : `Añadir ${c.title} a favoritos`}><Heart size={16} aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} /></button>
      <div className="body">
        <div className="row" style={{ gap: 4 }}><span className="badge brand">{c.category}</span><span className="badge">{c.level}</span></div>
        <h3><Link to={`/explore/${c.slug}`}>{c.title}</Link></h3>
        <span className="faint" style={{ fontSize: 12.5 }}>{c.instructor}</span>
        <div className="meta">
          <span className="rating"><Star size={14} aria-hidden="true" />{c.rating.toFixed(1)}<span className="faint" style={{ fontWeight: 400 }}>({c.reviews})</span></span>
          <span>{c.duration}</span>
        </div>
      </div>
      <div className="foot">
        <span className="meta"><Users size={14} aria-hidden="true" />{c.members} miembros · <span style={{ color: 'var(--ok)', fontWeight: 600 }}>{c.online} en línea</span></span>
        <span className="price">{c.price === 0 ? 'Gratis' : `${c.price} €`}</span>
      </div>
    </article>
  )
}
