import { Heart, Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import CourseCover from './CourseCover'
import { Avatar, CourseAvatar } from './ui'
import { ProgressBar } from './ProgressRing'

/** Datos que necesita la tarjeta de clase (los rellenan los cursos reales o los mocks). */
export interface CourseCardData {
  id: string | number
  title: string
  to: string
  color: string
  /** Portada del curso real (los mocks no la tienen). */
  coverVersion?: number | null
  /** Asignatura o grupo (p. ej. "3ºA · Aula 12"). */
  subtitle?: string
  teacherName?: string
  teacherId?: number
  students?: number
  /** Actividad reciente, en una línea (p. ej. "Próxima entrega: 6 dic"). */
  activity?: string
  /** 0–100; si falta no se muestra la barra. */
  progress?: number | null
  progressLabel?: string
  badges?: { label: string; tone?: 'ok' | 'warn' | 'danger' | 'brand' | 'coral' }[]
}

/** Tarjeta de clase: banner con la portada o el color, asignatura, profesor, alumnado, actividad y acceso rápido. */
export function CourseCardCompact({ course: c }: { course: CourseCardData }) {
  return (
    <div className="ccard mine" style={{ ['--course' as string]: c.color }}>
      <CourseCover courseId={c.id} version={c.coverVersion} color={c.color} className="banner" />
      <div className="mine-head">
        <CourseAvatar title={c.title} color={c.color} />
        <div className="mine-title">
          <h3><Link to={c.to}>{c.title}</Link></h3>
          {c.subtitle && <span className="mine-sub">{c.subtitle}</span>}
        </div>
      </div>
      <div className="body">
        {(c.teacherName || c.students !== undefined) && (
          <div className="mine-meta">
            {c.teacherName && <span className="row nowrap" style={{ gap: 6, minWidth: 0 }}><Avatar name={c.teacherName} userId={c.teacherId} size="sm" /><span className="clamp-1">{c.teacherName}</span></span>}
            {c.students !== undefined && <span className="row nowrap" style={{ gap: 4 }}><Users size={14} aria-hidden="true" />{c.students} {c.students === 1 ? 'alumno' : 'alumnos'}</span>}
          </div>
        )}
        {c.activity && <span className="mine-activity">{c.activity}</span>}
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
        <span className="meta"><span className="meta-line"><Users size={14} aria-hidden="true" />{c.members} miembros</span><span className="meta-online">{c.online} en línea</span></span>
        <span className="price">{c.price === 0 ? 'Gratis' : `${c.price} €`}</span>
      </div>
    </article>
  )
}
