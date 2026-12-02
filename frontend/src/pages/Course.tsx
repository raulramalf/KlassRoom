import { useCallback, useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { Archive, ClipboardList, Copy, GraduationCap, LogOut, MessageSquare, Newspaper, Route, Settings, TriangleAlert, UserCheck, Users, Video } from 'lucide-react'
import { api, type Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import CourseForm from '../components/CourseForm'
import { Crumbs } from '../components/PageHeader'
import { usePageTitle } from '../lib/title'
import { Empty, Spinner } from '../components/ui'
import StreamTab from './tabs/StreamTab'
import AssignmentsTab from './tabs/AssignmentsTab'
import PeopleTab from './tabs/PeopleTab'
import GradesTab from './tabs/GradesTab'
import AttendanceTab from './tabs/AttendanceTab'
import ChatTab from './tabs/ChatTab'
import MeetingTab from './tabs/MeetingTab'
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
  usePageTitle(course?.title)

  const load = useCallback(() => {
    api.course(courseId).then(setCourse).catch(() => setMissing(true))
  }, [courseId])
  useEffect(() => { setCourse(null); setMissing(false); load() }, [load])

  if (missing) return <Empty>Este curso no existe o no tienes acceso.</Empty>
  if (!course) return <Spinner />

  const tabs = [
    { key: 'stream', label: 'Tablón', icon: <Newspaper size={16} /> },
    { key: 'assignments', label: 'Trabajo de clase', icon: <ClipboardList size={16} /> },
    { key: 'people', label: 'Personas', icon: <Users size={16} /> },
    { key: 'grades', label: 'Calificaciones', icon: <GraduationCap size={16} /> },
    { key: 'attendance', label: 'Asistencia', icon: <UserCheck size={16} /> },
    { key: 'chat', label: 'Chat', icon: <MessageSquare size={16} /> },
    { key: 'meeting', label: 'Reunión', icon: <Video size={16} /> },
    { key: 'path', label: 'Ruta de aprendizaje', icon: <Route size={16} /> },
    ...(teacher ? [{ key: 'analytics', label: 'Alumnos en riesgo', icon: <TriangleAlert size={16} /> }] : []),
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

  const tabLabel = tabs.find(t => t.key === tab)?.label ?? 'Tablón'
  return (
    <div style={{ ['--course' as string]: course.color }}>
      <Crumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Cursos', to: '/' }, { label: course.title, to: `/courses/${courseId}/stream` }, { label: tabLabel }]} />
      <header className="course-head">
        <div className="ch-top">
          <div style={{ minWidth: 0 }}>
            <p className="eyebrow">{[course.section ?? 'Curso', course.teacherName].join(' · ')}</p>
            <h1>{course.title}</h1>
            {course.description && <p className="ph-desc clamp-1" title={course.description}>{course.description}</p>}
          </div>
          <div className="row">
            {course.joinCode && <button onClick={copyCode} title="Copiar código"><Copy size={14} aria-hidden="true" />Código <strong className="mono">{course.joinCode}</strong></button>}
            {teacher && <button onClick={() => setEditing(true)}><Settings size={14} aria-hidden="true" />Ajustes</button>}
            {teacher && <button onClick={archive}><Archive size={14} aria-hidden="true" />Archivar</button>}
            {!teacher && <button onClick={leave}><LogOut size={14} aria-hidden="true" />Abandonar</button>}
          </div>
        </div>
        <dl className="ch-meta">
          <div><dt>Profesor</dt><dd>{course.teacherName}</dd></div>
          <div><dt>Alumnos</dt><dd className="mono">{course.studentCount}</dd></div>
          {course.section && <div><dt>Grupo</dt><dd>{course.section}</dd></div>}
        </dl>
      </header>

      <nav className="tabs sticky" aria-label="Secciones del curso">
        {tabs.map(t => <NavLink key={t.key} to={`/courses/${courseId}/${t.key}`} className={`tab${tab === t.key ? ' active' : ''}`}>{t.icon}{t.label}</NavLink>)}
      </nav>

      {tab === 'stream' && <StreamTab courseId={courseId} teacher={teacher} />}
      {tab === 'assignments' && <AssignmentsTab courseId={courseId} teacher={teacher} />}
      {tab === 'people' && <PeopleTab courseId={courseId} teacher={teacher} />}
      {tab === 'grades' && <GradesTab courseId={courseId} teacher={teacher} />}
      {tab === 'attendance' && <AttendanceTab courseId={courseId} teacher={teacher} />}
      {tab === 'chat' && <ChatTab courseId={courseId} teacher={teacher} />}
      {tab === 'meeting' && <MeetingTab courseId={courseId} teacher={teacher} />}
      {tab === 'path' && <PathTab courseId={courseId} teacher={teacher} />}
      {tab === 'analytics' && teacher && <AnalyticsTab courseId={courseId} />}

      {editing && <CourseForm course={course} onClose={() => setEditing(false)} onSaved={c => { setEditing(false); setCourse(c) }} />}
    </div>
  )
}
