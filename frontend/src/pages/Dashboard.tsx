import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarClock, ClipboardCheck, ClipboardList, GraduationCap, Megaphone, MessageSquare, Plus, Star, Users } from 'lucide-react'
import { api, type CalendarItem, type Course, type CourseOverview, type Dashboard, type TodoItem } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate, timeAgo } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { HBars } from '../components/charts'
import { ActivityFeed, DeadlineList, WeekStrip } from '../components/dashboard'
import { Panel, StatCard } from '../components/kit'
import { useNewCourse } from '../components/NewCourse'
import { PageHeader } from '../components/PageHeader'
import { Avatar, Empty, Spinner } from '../components/ui'
import AdminDashboard from './admin/AdminDashboard'

const today = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })
const mondayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))

function useDashboardData() {
  const [courses, setCourses] = useState<Course[]>([])
  const [overview, setOverview] = useState<CourseOverview[]>([])
  const [todo, setTodo] = useState<TodoItem[]>([])
  const [week, setWeek] = useState<CalendarItem[]>([])
  const [dash, setDash] = useState<Dashboard | null>(null)
  const [ready, setReady] = useState(false)
  const monday = useMemo(() => mondayOf(new Date()), [])
  useEffect(() => {
    Promise.all([
      api.courses().then(setCourses).catch(() => {}), api.overview().then(setOverview).catch(() => {}), api.todo().then(setTodo).catch(() => {}),
      api.calendar(monday, new Date(monday.getTime() + 7 * 86400000)).then(setWeek).catch(() => {}), api.dashboard().then(setDash).catch(() => {}),
    ]).finally(() => setReady(true))
  }, [monday])
  return { courses, overview, todo, week, dash, ready, monday }
}

function QuickActions({ teacher }: { teacher: boolean }) {
  const nav = useNavigate()
  const newCourse = useNewCourse()
  return (
    <div className="quick">
      <button className="primary" onClick={newCourse}><Plus size={16} aria-hidden="true" />{teacher ? 'Crear clase' : 'Unirse a una clase'}</button>
      {teacher && <button onClick={() => nav('/assignments')}><ClipboardList size={15} aria-hidden="true" />Crear tarea</button>}
      {teacher && <button onClick={() => nav('/announcements')}><Megaphone size={15} aria-hidden="true" />Publicar anuncio</button>}
      <button onClick={() => nav('/messages')}><MessageSquare size={15} aria-hidden="true" />Enviar mensaje</button>
    </div>
  )
}

function Announcements({ items }: { items: Dashboard['announcements'] }) {
  if (items.length === 0) return <Empty icon={<Megaphone size={20} />}>No hay anuncios recientes.</Empty>
  return (
    <div>{items.slice(0, 4).map(p => (
      <Link key={p.id} className="row-item" to={`/courses/${p.courseId}/stream`} style={{ alignItems: 'flex-start' }}>
        <Avatar name={p.authorName} userId={p.authorId} size="sm" />
        <div className="grow"><span className="t">{p.title || p.content}</span><small><span className="cdot" style={{ background: p.courseColor, display: 'inline-block', marginRight: 6 }} aria-hidden="true" />{p.courseTitle} · {p.authorName} · {timeAgo(p.createdAt)}</small></div>
      </Link>
    ))}</div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') return <AdminDashboard />
  return <TeacherStudentDashboard />
}

function TeacherStudentDashboard() {
  usePageTitle('Panel')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const { courses, overview, todo, week, dash, ready, monday } = useDashboardData()
  const newCourse = useNewCourse()
  const [params, setParams] = useSearchParams()
  useEffect(() => { if (params.get('nuevo')) { newCourse(); setParams({}, { replace: true }) } }, [params, setParams, newCourse])

  if (!ready) return <Spinner />
  const avgs = overview.map(o => o.averagePercent).filter((v): v is number => v != null)
  const average = avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null
  const toGrade = overview.reduce((n, o) => n + o.toGrade, 0)
  const pending = todo.filter(t => t.kind === 'SUBMIT')
  const byId = Object.fromEntries(courses.map(c => [c.id, c]))

  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel' }]} title={`Hola, ${user?.name.split(' ')[0] ?? ''}`} eyebrow={today.format(new Date())}
        description={teacher ? 'Estado de tus clases y lo que requiere tu atención.' : 'Retoma lo que dejaste y mira qué hay de nuevo.'} actions={<QuickActions teacher={teacher} />} />

      <div className="statcards">
        {teacher ? <>
          <StatCard icon={GraduationCap} label="Clases activas" value={courses.length} tone="brand" to="/classes" />
          <StatCard icon={Users} label="Alumnos" value={dash?.stats.students ?? 0} tone="info" />
          <StatCard icon={ClipboardCheck} label="Por calificar" value={toGrade} hint={toGrade ? 'Entregas esperando nota' : 'Todo al día'} tone={toGrade ? 'warn' : 'ok'} to="/assignments" />
          <StatCard icon={CalendarClock} label="Próximas entregas" value={dash?.stats.upcoming ?? 0} hint="Tareas con plazo abierto" tone="brand" to="/assignments" />
        </> : <>
          <StatCard icon={GraduationCap} label="Clases" value={courses.length} tone="brand" to="/classes" />
          <StatCard icon={ClipboardList} label="Tareas pendientes" value={pending.length} hint={pending.some(t => t.overdue) ? 'Hay tareas atrasadas' : 'Por entregar'} tone={pending.some(t => t.overdue) ? 'danger' : 'warn'} to="/assignments" />
          <StatCard icon={ClipboardCheck} label="Tareas completadas" value={dash?.stats.completed ?? 0} tone="ok" />
          <StatCard icon={Star} label="Promedio actual" value={average === null ? '—' : `${average}%`} hint="Media de todas tus clases" tone="info" to="/grades" />
        </>}
      </div>

      {courses.length === 0 ? (
        <Empty icon={<GraduationCap size={22} />}><strong>Aún no tienes clases</strong><span>{teacher ? 'Crea tu primera clase para empezar.' : 'Pide el código a tu profesor y únete a una clase.'}</span></Empty>
      ) : teacher ? (
        <>
          <div className="dash-grid">
            <div className="span-8"><Panel title="Actividad reciente" flush><ActivityFeed items={dash?.activity ?? []} /></Panel></div>
            <div className="span-4"><Panel title="Por calificar" action={<Link to="/assignments" className="panel-link">Ver tareas</Link>} flush><DeadlineList items={todo.filter(t => t.kind === 'GRADE')} teacher /></Panel></div>
            <div className="span-7"><Panel title="Entregas recientes" action={<Link to="/assignments" className="panel-link">Ver todas</Link>} flush>
              {(dash?.recentSubmissions ?? []).length === 0 ? <Empty icon={<ClipboardCheck size={20} />}>Aún no hay entregas.</Empty> : (
                <div className="dt-wrap"><table className="dt"><caption className="sr-only">Entregas recientes de tus alumnos</caption>
                  <thead><tr><th scope="col">Alumno</th><th scope="col">Tarea</th><th scope="col">Cuándo</th><th scope="col">Estado</th></tr></thead>
                  <tbody>{dash!.recentSubmissions.slice(0, 6).map(s => (
                    <tr key={s.submissionId}>
                      <td><span className="cell-main"><Avatar name={s.studentName} userId={s.studentId} size="sm" /><span className="t">{s.studentName}</span></span></td>
                      <td><Link className="row-link" to={`/courses/${s.courseId}/assignments?tarea=${s.assignmentId}`}>{s.assignmentTitle}</Link><small className="faint" style={{ display: 'block' }}>{s.courseTitle}</small></td>
                      <td>{timeAgo(s.submittedAt)}</td>
                      <td>{s.grade != null ? <span className="badge ok">{s.grade}/{s.maxPoints}</span> : <span className="badge warn">Por calificar</span>}</td>
                    </tr>))}</tbody></table></div>
              )}
            </Panel></div>
            <div className="span-5"><Panel title="Rendimiento por clase"><HBars label="Nota media por clase" data={overview.map(o => ({ label: o.title, value: o.averagePercent, color: o.color }))} /></Panel></div>
            <div className="span-6"><Panel title="Anuncios recientes" action={<Link to="/announcements" className="panel-link">Ver todos</Link>} flush><Announcements items={dash?.announcements ?? []} /></Panel></div>
            <div className="span-6"><Panel title="Calendario semanal" action={<Link to="/calendar" className="panel-link">Abrir calendario</Link>}><WeekStrip items={week} from={monday} /></Panel></div>
          </div>
        </>
      ) : (
        <div className="dash-grid">
          <div className="span-7"><Panel title="Próximos vencimientos" action={<Link to="/assignments" className="panel-link">Ver tareas</Link>} flush><DeadlineList items={pending} teacher={false} /></Panel></div>
          <div className="span-5"><Panel title="Calificaciones recientes" action={<Link to="/grades" className="panel-link">Ver todas</Link>} flush>
            {(dash?.recentGrades ?? []).length === 0 ? <Empty icon={<Star size={20} />}>Aún no tienes notas.</Empty> : dash!.recentGrades.slice(0, 5).map(g => (
              <Link key={g.assignmentId} className="row-item" to={`/courses/${g.courseId}/grades`}>
                <span className="dot-lg" style={{ background: g.courseColor }} aria-hidden="true" />
                <div className="grow"><span className="t">{g.title}</span><small>{g.courseTitle}{g.gradedAt ? ` · ${fmtDate(g.gradedAt)}` : ''}</small></div>
                <strong className="num">{g.grade}/{g.maxPoints}</strong>
              </Link>))}
          </Panel></div>
          <div className="span-7"><Panel title="Mis clases y progreso" action={<Link to="/classes" className="panel-link">Ver clases</Link>} flush>
            {overview.map(o => (
              <Link key={o.courseId} className="row-item" to={`/courses/${o.courseId}/stream`}>
                <span className="course-av" style={{ background: o.color, width: 36, height: 36, borderRadius: 10, fontSize: 12 }} aria-hidden="true">{o.title.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()}</span>
                <div className="grow"><span className="t">{o.title}</span><small>{byId[o.courseId]?.teacherName ?? ''}{o.nextDue ? ` · próxima entrega ${fmtDate(o.nextDue)}` : ''}</small></div>
                <div style={{ width: 130 }}>{o.averagePercent === null ? <small>Sin notas</small> : <><div className="pbar" aria-hidden="true"><span style={{ width: `${o.averagePercent}%` }} /></div><small style={{ display: 'block', textAlign: 'right', marginTop: 2 }}>{o.averagePercent}% de media</small></>}</div>
              </Link>))}
          </Panel></div>
          <div className="span-5"><Panel title="Anuncios recientes" action={<Link to="/announcements" className="panel-link">Ver todos</Link>} flush><Announcements items={dash?.announcements ?? []} /></Panel></div>
          <div className="span-7"><Panel title="Actividad reciente" flush><ActivityFeed items={dash?.activity ?? []} /></Panel></div>
          <div className="span-5"><Panel title="Calendario semanal" action={<Link to="/calendar" className="panel-link">Abrir calendario</Link>}><WeekStrip items={week} from={monday} /></Panel></div>
        </div>
      )}
    </>
  )
}
