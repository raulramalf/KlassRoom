import { useCallback, useEffect, useState } from 'react'
import { api, type People } from '../../lib/api'
import { useToast } from '../../lib/toast'
import { Avatar, Spinner } from '../../components/ui'

export default function PeopleTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [data, setData] = useState<People | null>(null)
  const toast = useToast()
  const load = useCallback(() => { api.people(courseId).then(setData) }, [courseId])
  useEffect(load, [load])

  if (!data) return <Spinner />
  return (
    <div className="stack" style={{ gap: 22, maxWidth: 720 }}>
      <section className="stack" style={{ gap: 8 }}>
        <h3>Profesor</h3>
        <div className="card row"><Avatar name={data.teacher.name} size="lg" /><div><strong>{data.teacher.name}</strong><div className="muted" style={{ fontSize: 12 }}>{data.teacher.email}</div></div></div>
      </section>
      <section className="stack" style={{ gap: 8 }}>
        <h3>Compañeros · {data.students.length}</h3>
        <div className="card flush">
          {data.students.length === 0 && <p className="muted" style={{ padding: 18 }}>Todavía no hay alumnos. Comparte el código del curso.</p>}
          {data.students.map(s => (
            <div key={s.id} className="todo-item" style={{ cursor: 'default' }}>
              <Avatar name={s.name} />
              <div className="grow"><div>{s.name}</div>{teacher && <small className="faint">{s.email}</small>}</div>
              {teacher && <button className="ghost small danger" onClick={async () => {
                if (!window.confirm(`¿Quitar a ${s.name} del curso? Sus entregas se conservan.`)) return
                await api.removeStudent(courseId, s.id); toast('Alumno eliminado del curso'); load()
              }}>Quitar</button>}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
