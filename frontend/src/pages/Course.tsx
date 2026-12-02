import { useEffect, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Empty, Spinner } from '../components/ui'
import PathTab from './tabs/PathTab'
import AssignmentsTab from './tabs/AssignmentsTab'
import ChatTab from './tabs/ChatTab'
import AnalyticsTab from './tabs/AnalyticsTab'

export default function CoursePage() {
  const { id, tab = 'path' } = useParams()
  const courseId = Number(id)
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [course, setCourse] = useState<Course | null>(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    setCourse(null); setMissing(false)
    api.course(courseId).then(setCourse).catch(() => setMissing(true))
  }, [courseId])

  if (missing) return <Empty>Este curso no existe o no tienes acceso.</Empty>
  if (!course) return <Spinner />

  const tabs = [
    { key: 'path', label: 'Ruta de aprendizaje' },
    { key: 'assignments', label: 'Tareas' },
    { key: 'chat', label: 'Chat' },
    ...(teacher ? [{ key: 'analytics', label: 'Alumnos en riesgo' }] : []),
  ]

  return (
    <>
      <div className="page-head">
        <div><h1>{course.title}</h1><p>{course.description || `Profesor: ${course.teacherName}`}</p></div>
        {course.joinCode && <div className="row"><span className="muted">Código para unirse</span><span className="badge brand mono">{course.joinCode}</span></div>}
      </div>
      <nav className="tabs">
        {tabs.map(t => <NavLink key={t.key} to={`/courses/${courseId}/${t.key}`} className={`tab${tab === t.key ? ' active' : ''}`}>{t.label}</NavLink>)}
      </nav>
      {tab === 'path' && <PathTab courseId={courseId} teacher={teacher} />}
      {tab === 'assignments' && <AssignmentsTab courseId={courseId} teacher={teacher} />}
      {tab === 'chat' && <ChatTab courseId={courseId} />}
      {tab === 'analytics' && teacher && <AnalyticsTab courseId={courseId} />}
    </>
  )
}
