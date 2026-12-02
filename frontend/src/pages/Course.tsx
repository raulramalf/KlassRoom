import { useCallback, useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import CourseForm from '../components/CourseForm'
import { Empty, Spinner } from '../components/ui'
import StreamTab from './tabs/StreamTab'
import AssignmentsTab from './tabs/AssignmentsTab'
import PeopleTab from './tabs/PeopleTab'
import GradesTab from './tabs/GradesTab'
import AttendanceTab from './tabs/AttendanceTab'
import ChatTab from './tabs/ChatTab'
import PathTab from './tabs/PathTab'
import AnalyticsTab from './tabs/AnalyticsTab'

export default function CoursePage() {
  const { id, tab = 'stream' } = useParams()
  const courseId = Number(id)
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [course, setCourse] = useState<Course | null>(null)
  const [missing, setMissing] = useState(false)
  const [editing, setEditing] = useState(false)
  const nav = useNavigate()
  const toast = useToast()

  const load = useCallback(() => {
    api.course(courseId).then(setCourse).catch(() => setMissing(true))
  }, [courseId])
  useEffect(() => { setCourse(null); setMissing(false); load() }, [load])

  if (missing) return <Empty>Este curso no existe o no tienes acceso.</Empty>
  if (!course) return <Spinner />

  const tabs = [
    { key: 'stream', label: 'Tablón' },
    { key: 'assignments', label: 'Trabajo de clase' },
    { key: 'people', label: 'Personas' },
    { key: 'grades', label: 'Calificaciones' },
    { key: 'attendance', label: 'Asistencia' },
    { key: 'chat', label: 'Chat' },
    { key: 'path', label: 'Ruta de aprendizaje' },
    ...(teacher ? [{ key: 'analytics', label: 'Alumnos en riesgo' }] : []),
  ]

  const leave = async () => {
    if (!window.confirm(`¿Abandonar «${course.title}»? Podrás volver a unirte con el código.`)) return
    await api.leaveCourse(courseId)
    toast('Has abandonado el curso')
    nav('/')
  }
  const archive = async () => {
    if (!window.confirm(`¿Archivar «${course.title}»? Dejará de aparecer en Inicio, pero no se borra nada.`)) return
    await api.archiveCourse(courseId, true)
    toast('Curso archivado')
    nav('/')
  }
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(course.joinCode ?? ''); toast('Código copiado') } catch { toast('No se pudo copiar', 'error') }
  }

  return (
    <div style={{ ['--course' as string]: course.color }}>
      <div className="banner">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div>
            <h1>{course.title}</h1>
            <p>{[course.section, `Profesor: ${course.teacherName}`].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="row">
            {course.joinCode && <button onClick={copyCode} title="Copiar código">Código: <strong className="mono">{course.joinCode}</strong> 📋</button>}
            {teacher && <button onClick={() => setEditing(true)}>⚙ Ajustes</button>}
            {teacher && <button onClick={archive}>Archivar</button>}
            {!teacher && <button onClick={leave}>Abandonar</button>}
          </div>
        </div>
        {course.description && <p style={{ marginTop: 10, maxWidth: 720 }}>{course.description}</p>}
      </div>

      <nav className="tabs" aria-label="Secciones del curso">
        {tabs.map(t => <NavLink key={t.key} to={`/courses/${courseId}/${t.key}`} className={`tab${tab === t.key ? ' active' : ''}`}>{t.label}</NavLink>)}
      </nav>

      {tab === 'stream' && <StreamTab courseId={courseId} teacher={teacher} />}
      {tab === 'assignments' && <AssignmentsTab courseId={courseId} teacher={teacher} />}
      {tab === 'people' && <PeopleTab courseId={courseId} teacher={teacher} />}
      {tab === 'grades' && <GradesTab courseId={courseId} teacher={teacher} />}
      {tab === 'attendance' && <AttendanceTab courseId={courseId} teacher={teacher} />}
      {tab === 'chat' && <ChatTab courseId={courseId} />}
      {tab === 'path' && <PathTab courseId={courseId} teacher={teacher} />}
      {tab === 'analytics' && teacher && <AnalyticsTab courseId={courseId} />}

      {editing && <CourseForm course={course} onClose={() => setEditing(false)} onSaved={c => { setEditing(false); setCourse(c) }} />}
    </div>
  )
}
