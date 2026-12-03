import { useCallback, useEffect, useState } from 'react'
import { Archive } from 'lucide-react'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { CourseCardCompact } from '../components/CourseCard'
import { ContextHeader } from '../components/PageHeader'
import { Empty, Spinner } from '../components/ui'

export default function Archived() {
  usePageTitle('Cursos archivados')
  const { user } = useAuth()
  const [courses, setCourses] = useState<Course[] | null>(null)
  const toast = useToast()
  const load = useCallback(() => { api.courses(true).then(setCourses) }, [])
  useEffect(load, [load])

  return (
    <>
      <ContextHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Archivo' }]} icon={<Archive size={18} />} title="Cursos archivados" description="No aparecen en Inicio ni en el calendario. Puedes restaurarlos cuando quieras." />
      {courses === null ? <Spinner /> : courses.length === 0 ? <Empty icon={<Archive size={22} />}>No hay cursos archivados.</Empty> : (
        <div className="grid">
          {courses.map(c => (
            <div key={c.id} className="stack" style={{ gap: 8 }}>
              <CourseCardCompact course={{ id: c.id, title: c.title, color: c.color, coverVersion: c.coverVersion, to: `/courses/${c.id}/stream`, subtitle: c.section ?? c.teacherName }} />
              {user?.role === 'TEACHER' && <button onClick={async () => { await api.archiveCourse(c.id, false); toast('Curso restaurado'); load() }}>Restaurar curso</button>}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
