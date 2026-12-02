import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleCheck, ChevronRight, Plus } from 'lucide-react'
import { api, type Course, type TodoItem } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePageTitle } from '../lib/title'
import { fmtDateTime } from '../lib/format'
import { useToast } from '../lib/toast'
import CourseCard from '../components/CourseCard'
import CourseForm from '../components/CourseForm'
import { Empty, ErrorText, Modal, Spinner, useAction } from '../components/ui'

export default function Dashboard() {
  usePageTitle('Inicio')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [todo, setTodo] = useState<TodoItem[]>([])
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()

  // El botón + del panel lateral navega a /?nuevo=1 para abrir el modal correspondiente.
  useEffect(() => {
    if (params.get('nuevo')) {
      if (user?.role === 'TEACHER') setCreating(true); else setJoining(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams, user?.role])

  const load = useCallback(() => {
    api.courses().then(setCourses)
    api.todo().then(setTodo).catch(() => setTodo([]))
  }, [])
  useEffect(load, [load])

  return (
    <>
      <div className="page-head">
        <div><h1>Hola, {user?.name.split(' ')[0]}</h1><p>{teacher ? 'Resumen de tus cursos.' : 'Tus cursos y lo que tienes pendiente.'}</p></div>
        {teacher
          ? <button className="primary" onClick={() => setCreating(true)}><Plus size={16} />Crear curso</button>
          : <button className="primary" onClick={() => setJoining(true)}><Plus size={16} />Unirse a un curso</button>}
      </div>

      <div className="split">
        <section>
          {courses === null ? <Spinner /> : courses.length === 0 ? (
            <Empty>{teacher ? 'Aún no tienes cursos. Crea el primero.' : 'Aún no estás en ningún curso. Pide el código a tu profesor.'}</Empty>
          ) : <div className="grid">{courses.map(c => <CourseCard key={c.id} course={c} />)}</div>}
        </section>

        <aside className="stack">
          <h3>{teacher ? 'Por calificar' : 'Para hacer'}</h3>
          <div className="card flush">
            {todo.length === 0 && <p className="muted row" style={{ padding: 16 }}><CircleCheck size={16} style={{ color: 'var(--ok)' }} />{teacher ? 'Todo calificado' : 'Sin tareas pendientes'}</p>}
            {todo.slice(0, 6).map(t => (
              <Link key={`${t.kind}${t.assignmentId}`} to={`/courses/${t.courseId}/assignments`} className="todo-item">
                <span className="cdot" style={{ background: t.courseColor }} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                  <small className={t.overdue ? 'error' : 'faint'}>{t.kind === 'GRADE' ? `${t.pendingCount} por calificar` : (t.overdue ? 'Atrasada · ' : '') + fmtDateTime(t.dueDate)}</small>
                </div>
              </Link>
            ))}
            {todo.length > 6 && <Link to="/todo" className="todo-item muted">Ver las {todo.length}<ChevronRight size={14} /></Link>}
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
