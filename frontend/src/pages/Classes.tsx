import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Compass, GraduationCap, Plus, Search } from 'lucide-react'
import { api, type Course, type CourseOverview } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { CourseCardCompact, type CourseCardData } from '../components/CourseCard'
import { FilterPills } from '../components/kit'
import { useNewCourse } from '../components/NewCourse'
import { PageHeader } from '../components/PageHeader'
import { Empty, Spinner } from '../components/ui'

/** Mis clases: tarjetas con portada, asignatura, profesor, alumnado y actividad; clases activas y archivadas. */
export default function ClassesPage() {
  usePageTitle('Mis clases')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const toast = useToast()
  const newCourse = useNewCourse()
  const [params, setParams] = useSearchParams()
  const view = params.get('filtro') === 'archivadas' ? 'archivadas' : 'activas'
  const [active, setActive] = useState<Course[] | null>(null)
  const [archived, setArchived] = useState<Course[]>([])
  const [overview, setOverview] = useState<Record<number, CourseOverview>>({})
  const [q, setQ] = useState('')

  const load = () => {
    api.courses(false).then(setActive).catch(() => setActive([]))
    api.courses(true).then(setArchived).catch(() => setArchived([]))
    api.overview().then(rows => setOverview(Object.fromEntries(rows.map(r => [r.courseId, r])))).catch(() => {})
  }
  useEffect(load, [])

  const list = view === 'archivadas' ? archived : active ?? []
  const cards = useMemo(() => list.filter(c => !q.trim() || `${c.title} ${c.section ?? ''} ${c.teacherName}`.toLowerCase().includes(q.trim().toLowerCase())).map((c): CourseCardData => {
    const o = overview[c.id]
    return {
      id: c.id, title: c.title, color: c.color, coverVersion: c.coverVersion, to: `/courses/${c.id}/stream`,
      subtitle: c.section ?? 'Clase', teacherName: c.teacherName, students: c.studentCount,
      activity: view === 'archivadas' ? 'Archivada' : o?.nextDue ? `Próxima entrega: ${fmtDate(o.nextDue)}` : 'Sin entregas próximas',
      badges: view === 'archivadas' || !o ? [] : teacher
        ? [...(o.toGrade ? [{ label: `${o.toGrade} por calificar`, tone: 'warn' as const }] : []), ...(o.atRisk ? [{ label: `${o.atRisk} en riesgo`, tone: 'danger' as const }] : [])]
        : [...(o.averagePercent != null ? [{ label: `Nota ${o.averagePercent}%`, tone: 'brand' as const }] : []), ...(o.pending ? [{ label: `${o.pending} pendientes`, tone: 'coral' as const }] : [])],
    }
  }), [list, q, overview, teacher, view])

  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Mis clases' }]} title="Mis clases"
        description={teacher ? 'Gestiona tus clases, alumnado y entregas.' : 'Todas tus clases en un solo lugar.'}
        actions={<>
          <Link className="btn" to="/explore"><Compass size={15} aria-hidden="true" />Explorar catálogo</Link>
          <button className="primary" onClick={newCourse}><Plus size={16} aria-hidden="true" />{teacher ? 'Crear clase' : 'Unirse a una clase'}</button>
        </>} />

      <div className="toolbar">
        <FilterPills label="Estado de las clases" value={view} onChange={v => setParams(v === 'activas' ? {} : { filtro: v })}
          options={[{ key: 'activas', label: 'Activas', count: active?.length ?? 0 }, { key: 'archivadas', label: 'Archivadas', count: archived.length }]} />
        <span className="grow" />
        <label className="search-field wide"><span className="sr-only">Buscar clases</span><Search size={14} aria-hidden="true" /><input type="search" placeholder="Buscar clase, grupo o profesor" value={q} onChange={e => setQ(e.target.value)} /></label>
      </div>

      {active === null ? <Spinner /> : cards.length === 0 ? (
        <Empty icon={<GraduationCap size={22} />}>
          <strong>{q ? 'Sin resultados' : view === 'archivadas' ? 'No hay clases archivadas' : 'Aún no tienes clases'}</strong>
          <span>{q ? 'Prueba con otra búsqueda.' : view === 'archivadas' ? 'Las clases que archives aparecerán aquí.' : teacher ? 'Crea tu primera clase para empezar.' : 'Pide el código a tu profesor y únete a una clase.'}</span>
        </Empty>
      ) : (
        <div className="grid">
          {cards.map(c => (
            <div key={c.id} className="stack" style={{ gap: 8 }}>
              <CourseCardCompact course={c} />
              {view === 'archivadas' && teacher && <button onClick={async () => { await api.archiveCourse(Number(c.id), false); toast('Clase restaurada'); load() }}>Restaurar clase</button>}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
