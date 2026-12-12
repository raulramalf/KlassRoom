import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ClipboardList, Plus, Search } from 'lucide-react'
import { api, type Assignment, type Course, type Gradebook } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate, isOverdue } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { FilterPills, StatusBadge } from '../components/kit'
import { PageHeader } from '../components/PageHeader'
import { Empty, Modal, Spinner } from '../components/ui'

type Tone = 'ok' | 'warn' | 'danger' | 'info' | 'brand' | 'neutral'
interface Row { course: Course; a: Assignment; status: string; tone: Tone; group: string; submitted: number; toGrade: number; total: number }
type Filter = 'all' | 'upcoming' | 'assigned' | 'submitted' | 'missing' | 'graded' | 'tograde' | 'closed'

function studentRow(course: Course, a: Assignment): Row {
  const sub = a.submission
  const base = { course, a, submitted: sub ? 1 : 0, toGrade: 0, total: 1 }
  if (a.locked) return { ...base, status: 'Bloqueada', tone: 'neutral', group: 'locked' }
  if (sub?.grade != null) return { ...base, status: `Calificada · ${sub.grade}/${a.maxPoints}`, tone: 'ok', group: 'graded' }
  if (sub) return { ...base, status: 'Entregada', tone: 'info', group: 'submitted' }
  if (isOverdue(a.dueDate)) return { ...base, status: 'Sin entregar', tone: 'danger', group: 'missing' }
  return { ...base, status: 'Pendiente', tone: 'brand', group: 'assigned' }
}

function teacherRow(course: Course, a: Assignment, book: Gradebook | null): Row {
  const cells = (book?.rows ?? []).map(r => r.cells.find(c => c.assignmentId === a.id)).filter(Boolean)
  const toGrade = cells.filter(c => c!.status === 'SUBMITTED').length
  const graded = cells.filter(c => c!.status === 'GRADED').length
  const total = book?.rows.length ?? course.studentCount
  const closed = isOverdue(a.dueDate)
  if (toGrade > 0) return { course, a, status: `${toGrade} por calificar`, tone: 'warn', group: 'tograde', submitted: toGrade + graded, toGrade, total }
  if (closed && total > 0 && graded === total) return { course, a, status: 'Calificada', tone: 'ok', group: 'graded', submitted: graded, toGrade, total }
  return { course, a, status: closed ? 'Cerrada' : 'Abierta', tone: closed ? 'neutral' : 'brand', group: closed ? 'closed' : 'upcoming', submitted: toGrade + graded, toGrade, total }
}

function NewAssignmentModal({ courses, onClose }: { courses: Course[]; onClose: () => void }) {
  const nav = useNavigate()
  const [id, setId] = useState(courses[0]?.id ?? 0)
  return (
    <Modal title="Nueva tarea" onClose={onClose}>
      <form className="stack" onSubmit={e => { e.preventDefault(); nav(`/courses/${id}/assignments?nueva=1`) }}>
        <label>¿En qué clase?<select value={id} onChange={e => setId(Number(e.target.value))} autoFocus>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
        <p className="muted">Se abrirá el formulario de tarea de esa clase.</p>
        <div className="row between"><span /><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary">Continuar</button></div></div>
      </form>
    </Modal>
  )
}

/** Tareas: todas las tareas de todas tus clases, con estado, filtros y acciones rápidas. */
export default function AssignmentsPage() {
  usePageTitle('Tareas')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [courses, setCourses] = useState<Course[]>([])
  const [rows, setRows] = useState<Row[] | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [cls, setCls] = useState<number | 'all'>('all')
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    api.courses().then(async cs => {
      setCourses(cs)
      const lists = await Promise.all(cs.map(async c => {
        const [as, book] = await Promise.all([api.assignments(c.id).catch(() => [] as Assignment[]), teacher ? api.gradebook(c.id).catch(() => null) : Promise.resolve(null)])
        return as.map(a => teacher ? teacherRow(c, a, book) : studentRow(c, a))
      }))
      setRows(lists.flat().sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate)))
    }).catch(() => setRows([]))
  }, [teacher])

  const week = Date.now() + 7 * 86400000
  const matches = (r: Row, f: Filter) => {
    if (f === 'all') return true
    if (teacher) return f === 'upcoming' ? !isOverdue(r.a.dueDate) : f === 'tograde' ? r.group === 'tograde' : f === 'graded' ? r.group === 'graded' : f === 'closed' ? isOverdue(r.a.dueDate) : false
    if (f === 'upcoming') return (r.group === 'assigned') && new Date(r.a.dueDate).getTime() <= week
    return r.group === f
  }
  const base = useMemo(() => (rows ?? []).filter(r => (cls === 'all' || r.course.id === cls) && (!q.trim() || `${r.a.title} ${r.course.title}`.toLowerCase().includes(q.trim().toLowerCase()))), [rows, cls, q])
  const shown = base.filter(r => matches(r, filter))
  const count = (f: Filter) => base.filter(r => matches(r, f)).length

  const options: { key: Filter; label: string }[] = teacher
    ? [{ key: 'all', label: 'Todas' }, { key: 'upcoming', label: 'Próximas' }, { key: 'tograde', label: 'Por calificar' }, { key: 'graded', label: 'Calificadas' }, { key: 'closed', label: 'Cerradas' }]
    : [{ key: 'all', label: 'Todas' }, { key: 'upcoming', label: 'Próximas' }, { key: 'assigned', label: 'Asignadas' }, { key: 'submitted', label: 'Entregadas' }, { key: 'missing', label: 'Sin entregar' }, { key: 'graded', label: 'Calificadas' }]

  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Tareas' }]} title="Tareas"
        description={teacher ? 'Seguimiento de entregas y calificación de todas tus clases.' : 'Tus tareas pendientes, entregadas y calificadas.'}
        actions={teacher && courses.length > 0 ? <button className="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" />Nueva tarea</button> : undefined} />

      <div className="toolbar">
        <FilterPills label="Estado de las tareas" value={filter} onChange={setFilter} options={options.map(o => ({ ...o, count: count(o.key) }))} />
        <span className="grow" />
        <label className="search-field wide"><span className="sr-only">Buscar tareas</span><Search size={14} aria-hidden="true" /><input type="search" placeholder="Buscar tarea o clase" value={q} onChange={e => setQ(e.target.value)} /></label>
        <label className="sort-field"><span className="muted">Clase</span>
          <select value={cls} onChange={e => setCls(e.target.value === 'all' ? 'all' : Number(e.target.value))}><option value="all">Todas</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        </label>
      </div>

      {rows === null ? <Spinner /> : shown.length === 0 ? (
        <Empty icon={<ClipboardList size={22} />}><strong>No hay tareas con este filtro</strong><span>{teacher ? 'Crea una tarea o cambia el filtro.' : 'Cuando tus profesores publiquen tareas, aparecerán aquí.'}</span></Empty>
      ) : (
        <div className="panel"><div className="dt-wrap">
          <table className="dt">
            <caption className="sr-only">Tareas de todas tus clases, ordenadas por fecha de entrega</caption>
            <thead><tr>
              <th scope="col">Tarea</th><th scope="col">Clase</th><th scope="col">Entrega</th>
              {teacher && <th scope="col" className="num">Entregas</th>}
              <th scope="col">Estado</th><th scope="col"><span className="sr-only">Acciones</span></th>
            </tr></thead>
            <tbody>
              {shown.map(r => (
                <tr key={`${r.course.id}-${r.a.id}`}>
                  <td><div className="cell-main"><div><Link className="t row-link" to={`/courses/${r.course.id}/assignments?tarea=${r.a.id}`}>{r.a.title}</Link>{r.a.competencyTitle && <small>{r.a.competencyTitle}</small>}</div></div></td>
                  <td><span className="class-chip"><span className="cdot" style={{ background: r.course.color }} aria-hidden="true" />{r.course.title}</span></td>
                  <td><span className={isOverdue(r.a.dueDate) && r.group !== 'graded' && r.group !== 'submitted' ? 'overdue' : ''}>{fmtDate(r.a.dueDate)}</span><small className="faint" style={{ display: 'block' }}>{r.a.maxPoints} puntos</small></td>
                  {teacher && <td className="num">{r.submitted}/{r.total}</td>}
                  <td><StatusBadge tone={r.tone}>{r.status}</StatusBadge></td>
                  <td className="num"><Link className="btn small" to={`/courses/${r.course.id}/assignments?tarea=${r.a.id}`}>{teacher ? (r.toGrade > 0 ? 'Calificar' : 'Abrir') : r.group === 'assigned' || r.group === 'missing' ? 'Entregar' : 'Ver'}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="dt-foot"><span>{shown.length} {shown.length === 1 ? 'tarea' : 'tareas'}</span></div></div>
      )}
      {creating && <NewAssignmentModal courses={courses} onClose={() => setCreating(false)} />}
    </>
  )
}
