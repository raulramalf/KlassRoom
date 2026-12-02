import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Empty, ErrorText, Spinner, useAction } from '../components/ui'

export default function Dashboard() {
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [code, setCode] = useState('')
  const { busy, error, run } = useAction()

  const load = useCallback(() => { api.courses().then(setCourses) }, [])
  useEffect(load, [load])

  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => api.createCourse(title, description))) { setTitle(''); setDescription(''); load() }
  }
  const join = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => api.joinCourse(code))) { setCode(''); load() }
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Hola, {user?.name.split(' ')[0]}</h1><p>{teacher ? 'Tus cursos y su ruta de aprendizaje.' : 'Tus cursos y tu progreso.'}</p></div>
      </div>

      <form className="card row" onSubmit={teacher ? create : join} style={{ marginBottom: 20, alignItems: 'end' }}>
        {teacher ? (
          <>
            <label style={{ flex: 2, minWidth: 180 }}>Nuevo curso<input value={title} onChange={e => setTitle(e.target.value)} placeholder="Matemáticas 3º ESO" required maxLength={150} /></label>
            <label style={{ flex: 3, minWidth: 200 }}>Descripción<input value={description} onChange={e => setDescription(e.target.value)} placeholder="Opcional" maxLength={2000} /></label>
            <button className="primary" disabled={busy}>Crear curso</button>
          </>
        ) : (
          <>
            <label style={{ flex: 1, minWidth: 200 }}>Unirse con código<input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="MATH3A" required maxLength={12} /></label>
            <button className="primary" disabled={busy}>Unirme</button>
          </>
        )}
        <div style={{ flexBasis: '100%' }}><ErrorText error={error} /></div>
      </form>

      {courses === null ? <Spinner /> : courses.length === 0 ? (
        <Empty>{teacher ? 'Aún no tienes cursos. Crea el primero arriba.' : 'Aún no estás en ningún curso. Pide el código a tu profesor.'}</Empty>
      ) : (
        <div className="grid">
          {courses.map(c => (
            <Link key={c.id} to={`/courses/${c.id}`} className="card link stack">
              <div className="row between"><h2>{c.title}</h2>{c.joinCode && <span className="badge mono">{c.joinCode}</span>}</div>
              <p className="muted">{c.description || 'Sin descripción'}</p>
              <div className="row between faint"><span>{c.teacherName}</span><span>{c.studentCount} alumnos</span></div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
