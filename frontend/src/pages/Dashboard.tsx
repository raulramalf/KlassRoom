import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleCheck, ChevronRight, Plus } from 'lucide-react'
import { api, type Course, type TodoItem } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate, fmtDateTime } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import CourseForm from '../components/CourseForm'
import { PageHeader } from '../components/PageHeader'
import { CourseAvatar, Empty, ErrorText, Modal, Spinner, useAction } from '../components/ui'

export default function Dashboard() {
  usePageTitle('Inicio')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [todo, setTodo] = useState<TodoItem[]>([])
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
    api.courses().then(setCourses)
    api.todo().then(setTodo).catch(() => setTodo([]))
    api.dmUnread().then(r => setUnread(r.count)).catch(() => {})
  }, [])
  useEffect(load, [load])

  const next = todo.filter(t => !t.overdue && t.kind === 'SUBMIT')[0]
  const students = (courses ?? []).reduce((n, c) => n + c.studentCount, 0)
  const toGrade = todo.reduce((n, t) => n + t.pendingCount, 0)

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio' }]}
        eyebrow={teacher ? 'Panel del profesor' : 'Panel del alumno'}
        title={`Hola, ${user?.name.split(' ')[0]}`}
        description={teacher ? 'Resumen de tus cursos y de lo que requiere tu atención.' : 'Tus cursos y lo que tienes pendiente.'}
        actions={teacher
          ? <button className="primary" onClick={() => setCreating(true)}><Plus size={16} />Crear curso</button>
          : <button className="primary" onClick={() => setJoining(true)}><Plus size={16} />Unirse a un curso</button>}
      />

      <dl className="kpis">
        <div className="kpi"><dt>Cursos activos</dt><dd>{courses?.length ?? '–'}</dd></div>
        {teacher
          ? <div className="kpi"><dt>Entregas por calificar</dt><dd>{toGrade}</dd></div>
          : <div className="kpi"><dt>Tareas pendientes</dt><dd>{todo.length}</dd></div>}
        <div className="kpi"><dt>Mensajes sin leer</dt><dd>{unread}</dd></div>
        {teacher
          ? <div className="kpi"><dt>Alumnos</dt><dd>{students}</dd></div>
          : <div className="kpi"><dt>Próxima entrega</dt><dd style={{ fontSize: 22, paddingTop: 8 }}>{next ? fmtDate(next.dueDate) : 'Ninguna'}</dd></div>}
      </dl>

      <div className="split">
        <section aria-labelledby="cursos-h">
          <h2 id="cursos-h" className="section-title" style={{ marginBottom: 0 }}>Cursos</h2>
          {courses === null ? <Spinner /> : courses.length === 0 ? (
            <Empty>{teacher ? 'Aún no tienes cursos. Crea el primero.' : 'Aún no estás en ningún curso. Pide el código a tu profesor.'}</Empty>
          ) : (
            <div className="card flush table-wrap" style={{ borderTop: 0 }}>
              <table className="course-table">
                <caption className="sr-only">Lista de cursos</caption>
                <thead>
                  <tr>
                    <th scope="col">Curso</th><th scope="col" className="hide-sm">Grupo</th>
                    <th scope="col" className="hide-md">{teacher ? 'Alumnos' : 'Profesor'}</th>
                    {teacher && <th scope="col" className="hide-sm">Código</th>}
                    <th scope="col"><span className="sr-only">Accesos</span></th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map(c => (
                    <tr key={c.id}>
                      <td><Link className="title" to={`/courses/${c.id}/stream`}><CourseAvatar title={c.title} color={c.color} />{c.title}</Link></td>
                      <td className="hide-sm">{c.section ?? '—'}</td>
                      <td className="hide-md">{teacher ? <span className="mono">{c.studentCount}</span> : c.teacherName}</td>
                      {teacher && <td className="hide-sm"><span className="badge mono">{c.joinCode}</span></td>}
                      <td><span className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                        <Link className="btn small" to={`/courses/${c.id}/assignments`}>Trabajo</Link>
                        <Link className="btn small" to={`/courses/${c.id}/chat`}>Chat</Link>
                      </span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside aria-labelledby="pend-h" className="stack" style={{ gap: 0 }}>
          <h2 id="pend-h" className="section-title">{teacher ? 'Por calificar' : 'Para hacer'}</h2>
          <div className="card flush" style={{ borderTop: 0 }}>
            {todo.length === 0 && <p className="muted row" style={{ padding: 16 }}><CircleCheck size={16} style={{ color: 'var(--ok)' }} aria-hidden="true" />{teacher ? 'Todo calificado' : 'Sin tareas pendientes'}</p>}
            {todo.slice(0, 6).map(t => (
              <Link key={`${t.kind}${t.assignmentId}`} to={`/courses/${t.courseId}/assignments`} className="todo-item">
                <span className="cdot" style={{ background: t.courseColor }} aria-hidden="true" />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                  <small className={t.overdue ? 'error' : 'faint'}>{t.kind === 'GRADE' ? `${t.pendingCount} por calificar` : (t.overdue ? 'Atrasada · ' : '') + fmtDateTime(t.dueDate)}</small>
                </div>
              </Link>
            ))}
            {todo.length > 6 && <Link to="/todo" className="todo-item muted">Ver las {todo.length}<ChevronRight size={14} aria-hidden="true" /></Link>}
          </div>
        </aside>
      </div>

      {creating && <CourseForm onClose={() => setCreating(false)} onSaved={c => { setCreating(false); load(); nav(`/courses/${c.id}/stream`) }} />}
      {joining && <JoinModal onClose={() => setJoining(false)} onJoined={c => { setJoining(false); load(); nav(`/courses/${c.id}/stream`) }} />}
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
