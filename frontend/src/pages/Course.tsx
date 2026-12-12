import { useCallback, useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { Archive, ClipboardList, Copy, FolderOpen, GraduationCap, ImagePlus, Info, LogOut, MessageSquare, Newspaper, Route, Settings, TriangleAlert, UserCheck, Users, Video } from 'lucide-react'
import { api, type Course, type People } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import { useConfirm } from '../lib/confirm'
import CourseForm from '../components/CourseForm'
import { ContextHeader } from '../components/PageHeader'
import { useRightPanel } from '../lib/rightPanel'
import { lastCourse } from '../lib/shellState'
import { Avatar } from '../components/ui'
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
import FilesTab from './tabs/FilesTab'
import CourseCover from '../components/CourseCover'
import { useOverflowFade } from '../lib/overflow'

export default function CoursePage() {
  const { id, tab = 'stream' } = useParams()
  const courseId = Number(id)
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [course, setCourse] = useState<Course | null>(null)
  const tabsRef = useOverflowFade<HTMLElement>(`${tab}:${course?.id ?? ''}`)
  const [missing, setMissing] = useState(false)
  const [editing, setEditing] = useState(false)
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const panel = useRightPanel()
  const [people, setPeople] = useState<People | null>(null)
  const [online, setOnline] = useState<Set<number>>(new Set())
  usePageTitle(course?.title)

  const load = useCallback(() => {
    api.course(courseId).then(setCourse).catch(() => setMissing(true))
  }, [courseId])
  useEffect(() => { setCourse(null); setMissing(false); load(); lastCourse.set(courseId) }, [load, courseId])
  // Miembros y presencia para la cabecera de contexto y el panel de información.
  useEffect(() => {
    setPeople(null)
    api.people(courseId).then(setPeople).catch(() => {})
    const poll = () => api.online(courseId).then(ids => setOnline(new Set(ids))).catch(() => {})
    poll()
    const t = setInterval(poll, 30000)
    return () => clearInterval(t)
  }, [courseId])

  if (missing) return <Empty>Este curso no existe o no tienes acceso.</Empty>
  if (!course) return <Spinner />

  const tabs = [
    { key: 'stream', label: 'Tablón', icon: <Newspaper size={16} /> },
    { key: 'assignments', label: 'Trabajo de clase', icon: <ClipboardList size={16} /> },
    { key: 'people', label: 'Personas', icon: <Users size={16} /> },
    { key: 'grades', label: 'Calificaciones', icon: <GraduationCap size={16} /> },
    { key: 'attendance', label: 'Asistencia', icon: <UserCheck size={16} /> },
    { key: 'files', label: 'Archivos', icon: <FolderOpen size={16} /> },
    { key: 'chat', label: 'Chat', icon: <MessageSquare size={16} /> },
    { key: 'meeting', label: 'Reunión', icon: <Video size={16} /> },
    { key: 'path', label: 'Ruta', icon: <Route size={16} /> },
    ...(teacher ? [{ key: 'analytics', label: 'En riesgo', icon: <TriangleAlert size={16} /> }] : []),
  ]

  const leave = async () => {
    if (!(await confirm({ title: 'Abandonar curso', danger: true, confirmLabel: 'Abandonar', message: <>¿Abandonar <strong>{course.title}</strong>? Podrás volver a unirte con el código.</> }))) return
    await api.leaveCourse(courseId)
    toast('Has abandonado el curso')
    nav('/')
  }
  const archive = async () => {
    if (!(await confirm({ title: 'Archivar curso', danger: true, confirmLabel: 'Archivar', message: <>¿Archivar <strong>{course.title}</strong>? Dejará de aparecer en tu panel, pero no se borra nada y puedes restaurarlo.</> }))) return
    await api.archiveCourse(courseId, true)
    toast('Curso archivado')
    nav('/')
  }
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(course.joinCode ?? ''); toast('Código copiado') } catch { toast('No se pudo copiar', 'error') }
  }

  const tabLabel = tabs.find(t => t.key === tab)?.label ?? 'Tablón'
  const members = people ? [{ id: people.teacher.id, name: people.teacher.name, online: online.has(people.teacher.id) }, ...people.students.map(s => ({ id: s.id, name: s.name, online: online.has(s.id) }))] : []

  const info = (
    <>
      {course.description && <p>{course.description}</p>}
      <dl className="meta-row" style={{ border: 0, padding: 0 }}>
        <div><dt>Profesor</dt><dd>{course.teacherName}</dd></div>
        <div><dt>Alumnos</dt><dd>{course.studentCount}</dd></div>
        {course.section && <div><dt>Grupo</dt><dd>{course.section}</dd></div>}
      </dl>
      {course.joinCode && <div className="stack" style={{ gap: 4 }}><span className="eyebrow">Código para unirse</span><button onClick={copyCode}><Copy size={14} aria-hidden="true" /><span className="mono">{course.joinCode}</span></button></div>}
      <div className="stack" style={{ gap: 6 }}>
        <span className="eyebrow">Miembros · {members.filter(m => m.online).length} en línea</span>
        {members.map(m => <div key={m.name} className="row nowrap"><Avatar name={m.name} userId={m.id} size="sm" presence={m.online ? 'online' : 'off'} /><span>{m.name}</span><span className="sr-only">{m.online ? ', en línea' : ''}</span></div>)}
      </div>
    </>
  )

  return (
    <div>
      <ContextHeader
        crumbs={[{ label: 'Panel', to: '/' }, { label: 'Mis clases', to: '/classes' }, { label: course.title, to: `/courses/${courseId}/stream` }, { label: tabLabel }]}
        banner={(course.coverVersion || teacher) && (
          <CourseCover courseId={courseId} version={course.coverVersion} color={course.color} className={`course-banner${course.coverVersion ? '' : ' no-img'}`}>
            {teacher && <button className="banner-edit" onClick={() => setEditing(true)}><ImagePlus size={14} aria-hidden="true" />{course.coverVersion ? 'Cambiar portada' : 'Añadir portada'}</button>}
          </CourseCover>
        ) || undefined}
        icon="#" title={course.title} eyebrow={[course.section ?? 'Curso', course.teacherName].join(' · ')}
        description={course.description ? <span className="clamp-1" title={course.description}>{course.description}</span> : undefined}
        members={members} membersLabel={`${course.studentCount + 1} miembros`}
        actions={<>
          {course.joinCode && <button onClick={copyCode} title="Copiar código"><Copy size={14} aria-hidden="true" />Código <strong className="mono">{course.joinCode}</strong></button>}
          {teacher && <button onClick={() => setEditing(true)}><Settings size={14} aria-hidden="true" />Ajustes</button>}
          {teacher && <button onClick={archive}><Archive size={14} aria-hidden="true" />Archivar</button>}
          {!teacher && <button onClick={leave}><LogOut size={14} aria-hidden="true" />Abandonar</button>}
          <button className="tip" data-tip="Información del curso" onClick={() => panel.isOpen ? panel.close() : panel.open('Información del curso', info)} aria-expanded={panel.isOpen} aria-label="Información del curso"><Info size={15} aria-hidden="true" /></button>
        </>}
      />

      <nav ref={tabsRef} className="tabs sticky" aria-label="Secciones del curso">
        {tabs.map(t => <NavLink key={t.key} to={`/courses/${courseId}/${t.key}`} className={`tab${tab === t.key ? ' active' : ''}`}>{t.icon}{t.label}</NavLink>)}
      </nav>

      {tab === 'stream' && <StreamTab courseId={courseId} teacher={teacher} />}
      {tab === 'assignments' && <AssignmentsTab courseId={courseId} teacher={teacher} />}
      {tab === 'people' && <PeopleTab courseId={courseId} teacher={teacher} />}
      {tab === 'grades' && <GradesTab courseId={courseId} teacher={teacher} />}
      {tab === 'attendance' && <AttendanceTab courseId={courseId} teacher={teacher} />}
      {tab === 'files' && <FilesTab courseId={courseId} teacher={teacher} studentUploads={course.studentUploads} />}
      {tab === 'chat' && <ChatTab courseId={courseId} teacher={teacher} />}
      {tab === 'meeting' && <MeetingTab courseId={courseId} teacher={teacher} />}
      {tab === 'path' && <PathTab courseId={courseId} teacher={teacher} />}
      {tab === 'analytics' && teacher && <AnalyticsTab courseId={courseId} />}

      {editing && <CourseForm course={course} onClose={() => setEditing(false)} onSaved={c => { setEditing(false); setCourse(c) }} />}
    </div>
  )
}
