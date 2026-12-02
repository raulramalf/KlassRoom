import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, ChevronLeft, ChevronRight, ClipboardList, FileText, X } from 'lucide-react'
import { api, type CalendarItem, type Course, type EventKind } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtTime, localKey } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { PageHeader } from '../components/PageHeader'
import { ErrorText, useAction } from '../components/ui'

const DAYS: [string, string][] = [['Lun', 'Lunes'], ['Mar', 'Martes'], ['Mié', 'Miércoles'], ['Jue', 'Jueves'], ['Vie', 'Viernes'], ['Sáb', 'Sábado'], ['Dom', 'Domingo']]
const KIND_LABEL: Record<EventKind, string> = { EXAM: 'Examen', CLASS: 'Clase', MEETING: 'Reunión', OTHER: 'Otro' }
const month = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' })
const longDay = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })

export default function CalendarPage() {
  usePageTitle('Calendario')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [items, setItems] = useState<CalendarItem[]>([])
  const [selected, setSelected] = useState(() => localKey(new Date()))
  const [courses, setCourses] = useState<Course[]>([])
  const toast = useToast()

  const gridStart = useMemo(() => {
    const offset = (cursor.getDay() + 6) % 7
    return new Date(cursor.getFullYear(), cursor.getMonth(), 1 - offset)
  }, [cursor])
  const cells = useMemo(() => Array.from({ length: 42 }, (_, i) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)), [gridStart])

  const load = useCallback(() => {
    api.calendar(cells[0]!, new Date(cells[41]!.getTime() + 86400000)).then(setItems).catch(() => setItems([]))
  }, [cells])
  useEffect(load, [load])
  useEffect(() => { if (teacher) api.courses().then(setCourses) }, [teacher])

  const byDay = useMemo(() => {
    const m = new Map<string, CalendarItem[]>()
    for (const it of items) { const k = localKey(new Date(it.at)); m.set(k, [...(m.get(k) ?? []), it]) }
    return m
  }, [items])

  const todayKey = localKey(new Date())
  const dayItems = byDay.get(selected) ?? []
  const shift = (n: number) => setCursor(c => new Date(c.getFullYear(), c.getMonth() + n, 1))
  const monthLabel = month.format(cursor)

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Calendario' }]}
        eyebrow="Calendario"
        title={monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
        description="Entregas y eventos de todos tus cursos."
        actions={<>
          <button className="icon" onClick={() => shift(-1)} aria-label="Mes anterior"><ChevronLeft size={16} aria-hidden="true" /></button>
          <button onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); setSelected(todayKey) }}>Hoy</button>
          <button className="icon" onClick={() => shift(1)} aria-label="Mes siguiente"><ChevronRight size={16} aria-hidden="true" /></button>
        </>}
      />

      <div className="split">
        <table className="cal">
          <caption className="sr-only">Calendario de {monthLabel}</caption>
          <thead><tr>{DAYS.map(([short, long]) => <th key={short} scope="col"><abbr title={long} style={{ textDecoration: 'none' }}>{short}</abbr></th>)}</tr></thead>
          <tbody>
            {Array.from({ length: 6 }, (_, w) => (
              <tr key={w}>
                {cells.slice(w * 7, w * 7 + 7).map(d => {
                  const k = localKey(d)
                  const list = byDay.get(k) ?? []
                  const cls = ['cal-d', d.getMonth() !== cursor.getMonth() ? 'out' : '', k === todayKey ? 'today' : '', k === selected ? 'sel' : ''].join(' ')
                  return (
                    <td key={k}>
                      <button className={cls} onClick={() => setSelected(k)} aria-pressed={k === selected}>
                        <span className="sr-only">{longDay.format(d)}{list.length ? `, ${list.length} ${list.length === 1 ? 'elemento' : 'elementos'}` : ''}</span>
                        <span className="num" aria-hidden="true">{d.getDate()}</span>
                        {list.slice(0, 3).map(it => <span key={it.id} className="chip" aria-hidden="true" style={{ ['--c' as string]: it.courseColor }}>{it.source === 'ASSIGNMENT' && <FileText size={11} />}<span>{it.title}</span></span>)}
                        {list.length > 3 && <span className="faint" aria-hidden="true" style={{ fontSize: 11 }}>+{list.length - 3} más</span>}
                        {list.length > 0 && <span className="dots" aria-hidden="true">{list.slice(0, 4).map(it => <i key={it.id} className="cdot" style={{ background: it.courseColor, width: 7, height: 7 }} />)}</span>}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <aside className="stack" style={{ gap: 0 }} aria-labelledby="dia-h">
          <h2 id="dia-h" className="section-title cap" style={{ textTransform: 'none', fontFamily: 'var(--font)', letterSpacing: 0, fontSize: 14 }}>{longDay.format(new Date(selected + 'T00:00:00'))}</h2>
          <div className="card" style={{ borderTop: 0 }}>
            {dayItems.length === 0 && <p className="muted">Nada programado este día.</p>}
            {dayItems.map(it => (
              <div key={it.id} className="agenda-item" style={{ ['--c' as string]: it.courseColor }}>
                <span className="bar-v" aria-hidden="true" />
                <span className="faint" style={{ marginTop: 2 }} aria-hidden="true">{it.source === 'ASSIGNMENT' ? <ClipboardList size={16} /> : <CalendarClock size={16} />}</span>
                <div className="grow" style={{ minWidth: 0 }}>
                  <Link to={`/courses/${it.courseId}/${it.source === 'ASSIGNMENT' ? 'assignments' : 'stream'}`}><strong>{it.title}</strong></Link>
                  <div className="faint" style={{ fontSize: 12 }}>{it.courseTitle} · {it.source === 'ASSIGNMENT' ? `Entrega ${fmtTime(it.at)}` : `${it.eventKind ? KIND_LABEL[it.eventKind] : ''} ${fmtTime(it.at)}`}</div>
                  {it.detail && <div className="muted" style={{ fontSize: 12 }}>{it.detail}</div>}
                </div>
                {teacher && it.source === 'EVENT' && <button className="ghost icon small danger" onClick={async () => { await api.deleteEvent(it.refId); toast('Evento eliminado'); load() }} aria-label={`Eliminar evento ${it.title}`}><X size={14} aria-hidden="true" /></button>}
              </div>
            ))}
          </div>
          {teacher && courses.length > 0 && <div style={{ marginTop: 16 }}><NewEvent courses={courses} day={selected} onCreated={() => { toast('Evento creado'); load() }} /></div>}
        </aside>
      </div>
    </>
  )
}

function NewEvent({ courses, day, onCreated }: { courses: Course[]; day: string; onCreated: () => void }) {
  const [courseId, setCourseId] = useState(courses[0]!.id)
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('10:00')
  const [kind, setKind] = useState<EventKind>('EXAM')
  const { busy, error, run } = useAction()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const startsAt = new Date(`${day}T${time}:00`).toISOString()
    if (await run(() => api.createEvent(courseId, { title, description: '', startsAt, kind }))) { setTitle(''); onCreated() }
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Nuevo evento</h2>
      <label>Curso<select value={courseId} onChange={e => setCourseId(Number(e.target.value))}>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      <label>Título<input value={title} onChange={e => setTitle(e.target.value)} required maxLength={150} placeholder="Examen del tema 4" /></label>
      <div className="row nowrap">
        <label className="grow">Hora<input type="time" value={time} onChange={e => setTime(e.target.value)} required /></label>
        <label className="grow">Tipo<select value={kind} onChange={e => setKind(e.target.value as EventKind)}>{(Object.keys(KIND_LABEL) as EventKind[]).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
      </div>
      <ErrorText error={error} />
      <button className="primary" disabled={busy}>Crear el {day.split('-').reverse().join('/')}</button>
    </form>
  )
}
