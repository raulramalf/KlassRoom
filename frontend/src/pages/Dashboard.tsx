import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleCheck, ChevronRight, Plus } from 'lucide-react'
import { api, type CalendarItem, type Course, type CourseOverview, type TodoItem } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate, fmtDateTime, fmtTime, localKey } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import CourseForm from '../components/CourseForm'
import { PageHeader } from '../components/PageHeader'
import { CourseAvatar, Empty, ErrorText, Modal, Spinner, useAction } from '../components/ui'

type Kind = 'grade' | 'attendance'

/** Barra + cifra: la cifra siempre está, el color solo refuerza (verde / ámbar / rojo). */
function Meter({ value, kind }: { value: number | null; kind: Kind }) {
  if (value === null) return <span className="faint">—</span>
  const [ok, warn] = kind === 'grade' ? [70, 50] : [90, 75]
  const cls = value >= ok ? 'ok' : value >= warn ? 'warn' : 'danger'
  return (
    <span className={`meter ${cls}`}>
      <span className="meter-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, value)}%` }} /></span>
      <b>{value}%</b>
    </span>
  )
}

const dayHead = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'short' })

export default function Dashboard() {
  usePageTitle('Inicio')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [overview, setOverview] = useState<CourseOverview[] | null>(null)
  const [todo, setTodo] = useState<TodoItem[]>([])
  const [agenda, setAgenda] = useState<CalendarItem[]>([])
  const [unread, setUnread] = useState(0)
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()

  // El botón + del menú lateral navega a /?nuevo=1 para abrir el diálogo correspondiente.
  useEffect(() => {
    if (params.get('nuevo')) {
      if (teacher) setCreating(true); else setJoining(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams, teacher])

  const load = useCallback(() => {
    api.overview().then(setOverview).catch(() => setOverview([]))
    api.todo().then(setTodo).catch(() => setTodo([]))
    api.dmUnread().then(r => setUnread(r.count)).catch(() => {})
    const now = new Date()
    api.calendar(new Date(now.getFullYear(), now.getMonth(), now.getDate()), new Date(now.getTime() + 8 * 86400000)).then(setAgenda).catch(() => setAgenda([]))
  }, [])
  useEffect(load, [load])

  const days = useMemo(() => {
    const m = new Map<string, CalendarItem[]>()
    for (const it of agenda) { const k = localKey(new Date(it.at)); m.set(k, [...(m.get(k) ?? []), it]) }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [agenda])

  const rows = overview ?? []
  const toGrade = rows.reduce((n, r) => n + r.toGrade, 0)
  const atRisk = rows.reduce((n, r) => n + r.atRisk, 0)
  const next = rows.map(r => r.nextDue).filter((d): d is string => !!d).sort()[0]

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio' }]}
        eyebrow={teacher ? 'Panel del profesor' : 'Panel del alumno'}
        title={`Hola, ${user?.name.split(' ')[0]}`}
        description={teacher ? 'Estado de tus cursos y lo que requiere tu atención.' : 'Tus cursos, tus notas y lo que tienes pendiente.'}
        actions={teacher
          ? <button className="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" />Crear curso</button>
          : <button className="primary" onClick={() => setJoining(true)}><Plus size={16} aria-hidden="true" />Unirse a un curso</button>}
      />

      <dl className="kpis">
        <div className="kpi"><dt>Cursos activos</dt><dd>{overview ? rows.length : '–'}</dd></div>
        {teacher
          ? <><div className="kpi"><dt>Entregas por calificar</dt><dd>{toGrade}</dd></div>
              <div className="kpi"><dt>Alumnos en riesgo alto</dt><dd>{atRisk}</dd></div></>
          : <><div className="kpi"><dt>Tareas pendientes</dt><dd>{todo.length}</dd></div>
              <div className="kpi"><dt>Próxima entrega</dt><dd style={{ fontSize: 22, paddingTop: 8 }}>{next ? fmtDate(next) : 'Ninguna'}</dd></div></>}
        <div className="kpi"><dt>Mensajes sin leer</dt><dd>{unread}</dd></div>
      </dl>

      <section aria-labelledby="cursos-h">
          <h2 id="cursos-h" className="section-title">Resumen por curso</h2>
          {overview === null ? <Spinner /> : rows.length === 0 ? (
            <Empty>{teacher ? 'Aún no tienes cursos. Crea el primero.' : 'Aún no estás en ningún curso. Pide el código a tu profesor.'}</Empty>
          ) : (
            <div className="card flush table-wrap" style={{ borderTop: 0 }}>
              <table className="course-table">
                <caption className="sr-only">{teacher ? 'Estado de cada curso: alumnos, nota media, asistencia, riesgo y entregas por calificar' : 'Tu situación en cada curso: nota media, asistencia y tareas pendientes'}</caption>
                <thead>
                  <tr>
                    <th scope="col">Curso</th>
                    {teacher ? <th scope="col" className="num hide-sm">Alumnos</th> : null}
                    <th scope="col">{teacher ? 'Nota media' : 'Mi nota media'}</th>
                    <th scope="col" className="hide-sm">{teacher ? 'Asistencia' : 'Mi asistencia'}</th>
                    {teacher
                      ? <><th scope="col" className="num hide-md">En riesgo</th><th scope="col" className="num hide-md">Por calificar</th></>
                      : <><th scope="col" className="num hide-md">Pendientes</th><th scope="col" className="hide-md">Próxima entrega</th></>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.courseId}>
                      <td>
                        <Link className="title" to={`/courses/${r.courseId}/stream`}><CourseAvatar title={r.title} color={r.color} /><span>{r.title}<small className="faint block">{r.section ?? ''}</small></span></Link>
                      </td>
                      {teacher && <td className="num hide-sm">{r.students}</td>}
                      <td><Meter value={r.averagePercent} kind="grade" /></td>
                      <td className="hide-sm"><Meter value={r.attendancePercent} kind="attendance" /></td>
                      {teacher
                        ? <><td className="num hide-md">{r.atRisk > 0 ? <span className="badge danger">{r.atRisk}</span> : <span className="faint">0</span>}</td>
                            <td className="num hide-md">{r.toGrade > 0 ? <span className="badge warn">{r.toGrade}</span> : <span className="faint">0</span>}</td></>
                        : <><td className="num hide-md">{r.pending > 0 ? <span className="badge brand">{r.pending}</span> : <span className="faint">0</span>}</td>
                            <td className="hide-md">{r.nextDue ? fmtDate(r.nextDue) : '—'}</td></>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>

      <div className="grid-2">
          <section aria-labelledby="agenda-h">
            <h2 id="agenda-h" className="section-title">Agenda · próximos 7 días</h2>
            <div className="card flush" style={{ borderTop: 0 }}>
              {days.length === 0 && <p className="muted" style={{ padding: 16 }}>Nada programado en los próximos días.</p>}
              {days.map(([k, list]) => (
                <div key={k}>
                  <h3 className="day cap">{dayHead.format(new Date(k + 'T00:00:00'))}</h3>
                  {list.map(it => (
                    <Link key={it.id} to={`/courses/${it.courseId}/${it.source === 'ASSIGNMENT' ? 'assignments' : 'stream'}`} className="todo-item">
                      <span className="cdot" style={{ background: it.courseColor }} aria-hidden="true" />
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</div>
                        <small className="faint">{it.courseTitle} · {it.source === 'ASSIGNMENT' ? 'Entrega' : 'Evento'} {fmtTime(it.at)}</small>
                      </div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="pend-h">
            <h2 id="pend-h" className="section-title">{teacher ? 'Por calificar' : 'Para hacer'}</h2>
            <div className="card flush" style={{ borderTop: 0 }}>
              {todo.length === 0 && <p className="muted row" style={{ padding: 16 }}><CircleCheck size={16} style={{ color: 'var(--ok)' }} aria-hidden="true" />{teacher ? 'Todo calificado' : 'Sin tareas pendientes'}</p>}
              {todo.slice(0, 5).map(t => (
                <Link key={`${t.kind}${t.assignmentId}`} to={`/courses/${t.courseId}/assignments`} className="todo-item">
                  <span className="cdot" style={{ background: t.courseColor }} aria-hidden="true" />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                    <small className={t.overdue ? 'error' : 'faint'}>{t.kind === 'GRADE' ? `${t.pendingCount} por calificar` : (t.overdue ? 'Atrasada · ' : '') + fmtDateTime(t.dueDate)}</small>
                  </div>
                </Link>
              ))}
              {todo.length > 5 && <Link to="/todo" className="todo-item muted">Ver las {todo.length}<ChevronRight size={14} aria-hidden="true" /></Link>}
            </div>
          </section>
      </div>

      {creating && <CourseForm onClose={() => setCreating(false)} onSaved={(c: Course) => { setCreating(false); load(); nav(`/courses/${c.id}/stream`) }} />}
      {joining && <JoinModal onClose={() => setJoining(false)} onJoined={(c: Course) => { setJoining(false); load(); nav(`/courses/${c.id}/stream`) }} />}
    </>
  )
}

function JoinModal({ onClose, onJoined }: { onClose: () => void; onJoined: (c: Course) => void }) {
  const [code, setCode] = useState('')
  const { busy, error, run } = useAction()
  const toast = useToast()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const c = await run(() => api.joinCourse(code))
    if (c) { toast(`Te has unido a ${c.title}`); onJoined(c) }
  }
  return (
    <Modal title="Unirse a un curso" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted">Pide a tu profesor el código del curso (6 caracteres).</p>
        <label>Código del curso<input value={code} onChange={e => setCode(e.target.value.toUpperCase())} required maxLength={12} autoFocus placeholder="MATH3A" className="mono" /></label>
        <ErrorText error={error} />
        <div className="row between"><span /><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy}>Unirme</button></div></div>
      </form>
    </Modal>
  )
}
