import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Award, CalendarClock, ChevronRight, CircleCheck, Flame, Plus, Users } from 'lucide-react'
import { api, type AppNotification, type CalendarItem, type Course, type CourseOverview, type TodoItem } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate, fmtDateTime, fmtTime, localKey, timeAgo } from '../lib/format'
import { useRightPanel } from '../lib/rightPanel'
import { lastCourse } from '../lib/shellState'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { achievements, hoursLast7Days, PREVIEW_WIDGETS, streak, studyGroups } from '../mocks'
import { CourseCardCompact, type CourseCardData } from '../components/CourseCard'
import CourseForm from '../components/CourseForm'
import { ContextHeader } from '../components/PageHeader'
import ProgressRing, { ProgressBar } from '../components/ProgressRing'
import { Avatar, CourseAvatar, Empty, ErrorText, ExampleTag, Modal, useAction } from '../components/ui'

const dayHead = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'short' })
const today = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })

function NotificationDetail({ n, courseTitle, onRead }: { n: AppNotification; courseTitle?: string; onRead: () => void }) {
  return (
    <>
      <div className="stack" style={{ gap: 6 }}>
        {courseTitle && <span className="badge brand" style={{ width: 'fit-content' }}># {courseTitle}</span>}
        <h3 style={{ fontSize: 17, fontWeight: 800 }}>{n.title}</h3>
        {n.body && <p>{n.body}</p>}
        <small className="faint">{timeAgo(n.createdAt)}</small>
      </div>
      <div className="row">
        {n.link && <Link className="btn primary" to={n.link}>Abrir<ChevronRight size={14} aria-hidden="true" /></Link>}
        {!n.read && <button onClick={onRead}>Marcar como leída</button>}
      </div>
    </>
  )
}

export default function Dashboard() {
  usePageTitle('Inicio')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const panel = useRightPanel()
  const [overview, setOverview] = useState<CourseOverview[] | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [progress, setProgress] = useState<Record<number, number | null>>({})
  const [todo, setTodo] = useState<TodoItem[]>([])
  const [agenda, setAgenda] = useState<CalendarItem[]>([])
  const [news, setNews] = useState<AppNotification[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()

  // El botón + del rail y de la barra lateral navega a /?nuevo=1 para abrir el diálogo correspondiente.
  useEffect(() => {
    if (params.get('nuevo')) {
      if (teacher) setCreating(true); else setJoining(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams, teacher])

  const load = useCallback(() => {
    api.overview().then(setOverview).catch(() => setOverview([]))
    api.courses().then(cs => {
      setCourses(cs)
      // Progreso real de la ruta de aprendizaje (competencias dominadas / total), solo para alumnos.
      if (user?.role === 'STUDENT') {
        Promise.all(cs.map(c => api.path(c.id).then(p => [c.id, p.length ? Math.round(100 * p.filter(s => s.status === 'MASTERED').length / p.length) : null] as const).catch(() => [c.id, null] as const)))
          .then(list => setProgress(Object.fromEntries(list)))
      }
    }).catch(() => setCourses([]))
    api.todo().then(setTodo).catch(() => setTodo([]))
    api.notifications().then(d => setNews(d.items.slice(0, 8))).catch(() => setNews([]))
    const now = new Date()
    api.calendar(new Date(now.getFullYear(), now.getMonth(), now.getDate()), new Date(now.getTime() + 8 * 86400000)).then(setAgenda).catch(() => setAgenda([]))
  }, [user?.role])
  useEffect(load, [load])

  const days = useMemo(() => {
    const m = new Map<string, CalendarItem[]>()
    for (const it of agenda) { const k = localKey(new Date(it.at)); m.set(k, [...(m.get(k) ?? []), it]) }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [agenda])

  const rows = overview ?? []
  const titleById = useMemo(() => Object.fromEntries(courses.map(c => [c.id, c])), [courses])
  const cards: CourseCardData[] = rows.map(r => ({
    id: r.courseId, title: r.title, color: r.color, to: `/courses/${r.courseId}/stream`,
    subtitle: r.section ?? titleById[r.courseId]?.teacherName,
    progress: teacher ? null : progress[r.courseId] ?? null,
    progressLabel: `Competencias dominadas en ${r.title}`,
    badges: teacher
      ? [...(r.averagePercent != null ? [{ label: `Media ${r.averagePercent}%`, tone: 'brand' as const }] : []), ...(r.toGrade ? [{ label: `${r.toGrade} por calificar`, tone: 'warn' as const }] : []), ...(r.atRisk ? [{ label: `${r.atRisk} en riesgo`, tone: 'danger' as const }] : [])]
      : [...(r.averagePercent != null ? [{ label: `Nota ${r.averagePercent}%`, tone: 'brand' as const }] : []), ...(r.pending ? [{ label: `${r.pending} pendientes`, tone: 'coral' as const }] : [])],
  }))

  const next = todo[0]
  const nextCourse = next ? titleById[next.courseId] : undefined
  const last = lastCourse.get() ?? courses[0]?.id
  const openNews = (n: AppNotification) => panel.open('Novedad', (
    <NotificationDetail n={n} courseTitle={n.courseId ? titleById[n.courseId]?.title : undefined}
      onRead={() => { api.readNotification(n.id).then(() => { load(); panel.close() }) }} />
  ))
  const dateLabel = today.format(new Date())

  return (
    <>
      <ContextHeader
        crumbs={[{ label: 'Inicio' }]}
        eyebrow={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
        title={`Hola, ${user?.name.split(' ')[0]}`}
        description={teacher ? 'Estado de tus cursos y lo que requiere tu atención.' : 'Retoma lo que dejaste y mira qué hay de nuevo en tu comunidad.'}
        actions={<>
          {PREVIEW_WIDGETS && !teacher && (
            <span className="row" style={{ gap: 10 }} aria-label="Racha y meta semanal (ejemplo)">
              {/* TODO: conectar con racha y meta semanal */}
              <span className="badge coral"><Flame size={13} aria-hidden="true" />Racha {streak.days} días</span>
              <ProgressRing value={100 * streak.doneHours / streak.weeklyGoalHours} size={44} label={`Meta semanal: ${streak.doneHours} de ${streak.weeklyGoalHours} horas`} />
              <ExampleTag>Ejemplo</ExampleTag>
            </span>
          )}
          {last && <button onClick={() => nav(`/courses/${last}/stream`)}>Ir a mi último curso<ChevronRight size={14} aria-hidden="true" /></button>}
          {teacher
            ? <button className="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" />Crear curso</button>
            : <button className="primary" onClick={() => setJoining(true)}><Plus size={16} aria-hidden="true" />Unirse a un curso</button>}
        </>}
      />

      <section aria-labelledby="continuar-h" style={{ marginBottom: 24 }}>
        <h2 id="continuar-h" className="section-title">{teacher ? 'Lo siguiente' : 'Continúa donde lo dejaste'}</h2>
        {!next ? (
          <Empty icon={<CircleCheck size={22} />}><strong>{teacher ? 'Todo calificado' : 'Estás al día'}</strong><span>{teacher ? 'No hay entregas esperando nota.' : 'No tienes tareas pendientes ahora mismo.'}</span></Empty>
        ) : (
          <div className="card row" data-spot style={{ gap: 16, flexWrap: 'wrap', borderLeft: `4px solid ${next.courseColor}` }}>
            <CourseAvatar title={next.courseTitle} color={next.courseColor} size="lg" />
            <div className="grow" style={{ minWidth: 220 }}>
              <span className="eyebrow"># {next.courseTitle}</span>
              <h3 style={{ fontSize: 17, fontWeight: 800 }}>{next.title}</h3>
              <span className={next.overdue ? 'error' : 'muted'}>{next.kind === 'GRADE' ? `${next.pendingCount} entregas por calificar` : `${next.overdue ? 'Atrasada · ' : 'Entrega '}${fmtDateTime(next.dueDate)}`}</span>
              {!teacher && nextCourse && progress[next.courseId] != null && <div style={{ maxWidth: 360, marginTop: 8 }}><ProgressBar value={progress[next.courseId] ?? 0} label={`Competencias dominadas en ${next.courseTitle}`} /><small className="faint">{progress[next.courseId] ?? 0}% de la ruta dominada</small></div>}
            </div>
            <Link className="btn primary lg" to={`/courses/${next.courseId}/assignments`}>{teacher ? 'Ir a calificar' : 'Continuar'}<ChevronRight size={16} aria-hidden="true" /></Link>
          </div>
        )}
      </section>

      <div className="split" style={{ marginBottom: 24 }}>
        <section aria-labelledby="novedades-h">
          <h2 id="novedades-h" className="section-title">Novedades</h2>
          <div className="card flush">
            {news === null && <div style={{ padding: 16 }}><div className="skeleton"><i /><i /><i /></div></div>}
            {news && news.length === 0 && <p className="muted" style={{ padding: 16 }}>No hay novedades todavía.</p>}
            <ul className="feed">
              {(news ?? []).map(n => {
                const c = n.courseId ? titleById[n.courseId] : undefined
                const mention = /coment/i.test(n.title)
                return (
                  <li key={n.id}>
                    <button className={`feed-item${n.read ? '' : ' unread'}${mention ? ' is-mention' : ''}`} onClick={() => openNews(n)}>
                      {c ? <CourseAvatar title={c.title} color={c.color} size="lg" /> : <Avatar name={n.title} size="lg" />}
                      <span style={{ minWidth: 0 }}>
                        <span className="who"><strong>{n.title}</strong>{c && <small># {c.title}</small>}</span>
                        {n.body && <span className="snip">{n.body}</span>}
                      </span>
                      <small>{timeAgo(n.createdAt)}{!n.read && <span className="sr-only"> · sin leer</span>}</small>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <aside className="stack" style={{ gap: 24 }}>
          <section aria-labelledby="agenda-h">
            <h2 id="agenda-h" className="section-title">Agenda · próximos 7 días</h2>
            <div className="card flush">
              {days.length === 0 && <p className="muted" style={{ padding: 16 }}>Nada programado en los próximos días.</p>}
              {days.map(([k, list]) => (
                <div key={k}>
                  <h3 className="day cap">{dayHead.format(new Date(k + 'T00:00:00'))}</h3>
                  {list.map(it => (
                    <Link key={it.id} to={`/courses/${it.courseId}/${it.source === 'ASSIGNMENT' ? 'assignments' : 'stream'}`} className="todo-item">
                      <span className="cdot" style={{ background: it.courseColor }} aria-hidden="true" />
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</div>
                        <small className="faint">{it.courseTitle} · {it.source === 'ASSIGNMENT' ? 'Entrega' : 'Evento'} {fmtTime(it.at)}</small>
                      </div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </section>
          <section aria-labelledby="pend-h">
            <h2 id="pend-h" className="section-title">{teacher ? 'Por calificar' : 'Para hacer'}</h2>
            <div className="card flush">
              {todo.length === 0 && <p className="muted row" style={{ padding: 16 }}><CircleCheck size={16} style={{ color: 'var(--ok)' }} aria-hidden="true" />{teacher ? 'Todo calificado' : 'Sin tareas pendientes'}</p>}
              {todo.slice(0, 4).map(t => (
                <Link key={`${t.kind}${t.assignmentId}`} to={`/courses/${t.courseId}/assignments`} className="todo-item">
                  <span className="cdot" style={{ background: t.courseColor }} aria-hidden="true" />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                    <small className={t.overdue ? 'error' : 'faint'}>{t.kind === 'GRADE' ? `${t.pendingCount} por calificar` : (t.overdue ? 'Atrasada · ' : '') + fmtDate(t.dueDate)}</small>
                  </div>
                </Link>
              ))}
              {todo.length > 4 && <Link to="/todo" className="todo-item muted">Ver las {todo.length}<ChevronRight size={14} aria-hidden="true" /></Link>}
            </div>
          </section>
        </aside>
      </div>

      <section aria-labelledby="cursos-h" style={{ marginBottom: 24 }}>
        <h2 id="cursos-h" className="section-title">Mis cursos</h2>
        {overview === null ? <div className="grid"><div className="skel-card" /><div className="skel-card" /></div> : cards.length === 0 ? (
          <Empty>{teacher ? 'Aún no tienes cursos. Crea el primero con el botón de arriba.' : 'Aún no estás en ningún curso. Pide el código a tu profesor.'}</Empty>
        ) : <div className="grid">{cards.map(c => <CourseCardCompact key={c.id} course={c} />)}</div>}
      </section>

      {PREVIEW_WIDGETS && (
        <div className="grid-2">
          <section aria-labelledby="grupos-h">
            <h2 id="grupos-h" className="section-title row" style={{ justifyContent: 'space-between' }}>Grupos de estudio activos <ExampleTag /></h2>
            {/* TODO: conectar con grupos de estudio (hoy no existe la funcionalidad) */}
            <div className="card flush">
              {studyGroups.map(g => (
                <div key={g.id} className="row-dense" style={{ minHeight: 52 }}>
                  <span className="stack-avatars" aria-hidden="true">{g.members.slice(0, 3).map(m => <Avatar key={m} name={m} size="sm" />)}</span>
                  <div className="grow" style={{ minWidth: 0 }}><strong>{g.name}</strong><div className="faint" style={{ fontSize: 12.5 }}><Users size={12} aria-hidden="true" style={{ verticalAlign: -2 }} /> {g.members.length} miembros · {g.online} en línea</div></div>
                  <span className="badge"><CalendarClock size={12} aria-hidden="true" />{g.next}</span>
                </div>
              ))}
            </div>
          </section>
          <section aria-labelledby="logros-h">
            <h2 id="logros-h" className="section-title row" style={{ justifyContent: 'space-between' }}>Logros y horas <ExampleTag /></h2>
            {/* TODO: conectar con insignias y horas de estudio */}
            <div className="card stack" style={{ gap: 16 }}>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                {achievements.map(a => <div key={a.id} className="achv" data-tilt="6"><span className="medal"><Award size={20} aria-hidden="true" /></span>{a.title}<span className="faint" style={{ fontWeight: 400 }}>{a.hint}</span></div>)}
              </div>
              <div>
                <div className="bars7" role="img" aria-label={`Horas de estudio de los últimos 7 días: ${hoursLast7Days.map(h => `${h.day} ${h.hours} h`).join(', ')}`}>
                  {hoursLast7Days.map((h, i) => <div key={i} className={`col${i === hoursLast7Days.length - 1 ? ' today' : ''}`}><i style={{ height: `${Math.max(4, h.hours / 1.8 * 100)}%` }} /><span>{h.day}</span></div>)}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {creating && <CourseForm onClose={() => setCreating(false)} onSaved={(c: Course) => { setCreating(false); load(); nav(`/courses/${c.id}/stream`) }} />}
      {joining && <JoinModal onClose={() => setJoining(false)} onJoined={(c: Course) => { setJoining(false); load(); nav(`/courses/${c.id}/stream`) }} />}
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
