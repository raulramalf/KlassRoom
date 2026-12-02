import { useCallback, useEffect, useState } from 'react'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { Empty, Spinner } from '../components/ui'
import CourseCard from '../components/CourseCard'

export default function Archived() {
  usePageTitle('Cursos archivados')
  const { user } = useAuth()
  const [courses, setCourses] = useState<Course[] | null>(null)
  const toast = useToast()
  const load = useCallback(() => { api.courses(true).then(setCourses) }, [])
  useEffect(load, [load])

  return (
    <>
      <div className="page-head"><div><h1>Cursos archivados</h1><p>No aparecen en Inicio ni en el calendario. Puedes restaurarlos cuando quieras.</p></div></div>
      {courses === null ? <Spinner /> : courses.length === 0 ? <Empty>No hay cursos archivados.</Empty> : (
        <div className="grid">
          {courses.map(c => (
            <div key={c.id} className="stack" style={{ gap: 8 }}>
              <CourseCard course={c} />
              {user?.role === 'TEACHER' && <button onClick={async () => { await api.archiveCourse(c.id, false); toast('Curso restaurado'); load() }}>Restaurar curso</button>}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
