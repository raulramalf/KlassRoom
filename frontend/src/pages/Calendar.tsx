import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarClock, ChevronLeft, ChevronRight, ClipboardList, FileText, Plus, X } from 'lucide-react'
import { api, type CalendarItem, type Course, type EventKind } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useConfirm } from '../lib/confirm'
import { fmtTime, localKey } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { Field } from '../components/kit'
import { PageHeader } from '../components/PageHeader'
import { ErrorText, Modal, useAction } from '../components/ui'

type View = 'month' | 'week' | 'day'
const VIEW_LABEL: Record<View, string> = { month: 'Mes', week: 'Semana', day: 'Día' }
const VIEW_PARAM: Record<string, View> = { mes: 'month', semana: 'week', dia: 'day' }
const PARAM_OF: Record<View, string> = { month: 'mes', week: 'semana', day: 'dia' }
const DAYS: [string, string][] = [['Lun', 'Lunes'], ['Mar', 'Martes'], ['Mié', 'Miércoles'], ['Jue', 'Jueves'], ['Vie', 'Viernes'], ['Sáb', 'Sábado'], ['Dom', 'Domingo']]
const KIND_LABEL: Record<EventKind, string> = { EXAM: 'Examen', CLASS: 'Clase', MEETING: 'Reunión', OTHER: 'Otro' }
const month = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' })
const longDay = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })
const shortMonth = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7))
const parseKey = (k: string | null) => { const m = k && /^(\d{4})-(\d{2})-(\d{2})$/.exec(k); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date() }

export default function CalendarPage() {
  usePageTitle('Calendario')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const toast = useToast()
  const confirm = useConfirm()
  const [params, setParams] = useSearchParams()
  const view: View = VIEW_PARAM[params.get('vista') ?? ''] ?? 'month'
  const anchor = useMemo(() => parseKey(params.get('fecha')), [params])
  const [items, setItems] = useState<CalendarItem[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [selected, setSelected] = useState(() => localKey(anchor))
  const [creating, setCreating] = useState<{ day: string; time: string } | null>(null)
  const todayKey = localKey(new Date())

  const go = (v: View, d: Date) => setParams({ vista: PARAM_OF[v], fecha: localKey(d) }, { replace: true })

  // Rango visible según la vista.
  const range = useMemo(() => {
    if (view === 'day') return { from: anchor, days: 1 }
    if (view === 'week') return { from: mondayOf(anchor), days: 7 }
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
    return { from: mondayOf(first), days: 42 }
  }, [view, anchor])
  const days = useMemo(() => Array.from({ length: range.days }, (_, i) => addDays(range.from, i)), [range])

  const load = useCallback(() => {
    api.calendar(range.from, addDays(range.from, range.days)).then(setItems).catch(() => setItems([]))
  }, [range])
  useEffect(load, [load])
  useEffect(() => { if (teacher) api.courses().then(setCourses).catch(() => {}) }, [teacher])
  useEffect(() => { setSelected(localKey(anchor)) }, [anchor])

  const byDay = useMemo(() => {
    const m = new Map<string, CalendarItem[]>()
    for (const it of items) { const k = localKey(new Date(it.at)); m.set(k, [...(m.get(k) ?? []), it]) }
    for (const list of m.values()) list.sort((a, b) => a.at.localeCompare(b.at))
    return m
  }, [items])

  const shift = (n: number) => {
    if (view === 'month') go(view, new Date(anchor.getFullYear(), anchor.getMonth() + n, 1))
    else go(view, addDays(anchor, n * (view === 'week' ? 7 : 1)))
  }
  const label = view === 'month' ? cap(month.format(anchor))
    : view === 'week' ? `${shortMonth.format(days[0]!)} – ${shortMonth.format(days[6]!)} de ${days[6]!.getFullYear()}`
    : cap(longDay.format(anchor))
  const unit = { month: 'mes', week: 'semana', day: 'día' }[view]
  const removeEvent = async (it: CalendarItem) => {
    if (!(await confirm({ title: 'Eliminar evento', danger: true, confirmLabel: 'Eliminar', message: <>¿Eliminar <strong>{it.title}</strong> del calendario?</> }))) return
    await api.deleteEvent(it.refId); toast('Evento eliminado'); load()
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Panel', to: '/' }, { label: 'Calendario' }]}
        eyebrow="Calendario"
        title={label}
        description="Entregas y eventos de todas tus clases."
        actions={<>
          <div className="segmented" role="group" aria-label="Vista del calendario">
            {(Object.keys(VIEW_LABEL) as View[]).map(v => <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => go(v, view === 'month' ? parseKey(selected) : anchor)}>{VIEW_LABEL[v]}</button>)}
          </div>
          <button className="icon" onClick={() => shift(-1)} aria-label={`${cap(unit)} anterior`}><ChevronLeft size={16} aria-hidden="true" /></button>
          <button onClick={() => go(view, new Date())}>Hoy</button>
          <button className="icon" onClick={() => shift(1)} aria-label={`${cap(unit)} siguiente`}><ChevronRight size={16} aria-hidden="true" /></button>
          {teacher && courses.length > 0 && <button className="primary" onClick={() => setCreating({ day: view === 'month' ? selected : localKey(anchor), time: '10:00' })}><Plus size={16} aria-hidden="true" />Nuevo evento</button>}
        </>}
      />

      {view === 'month' && (
        <MonthView days={days} anchor={anchor} byDay={byDay} selected={selected} todayKey={todayKey} onSelect={setSelected} teacher={teacher} onRemove={removeEvent}
          canCreate={teacher && courses.length > 0} onCreate={() => setCreating({ day: selected, time: '10:00' })} />
      )}
      {view !== 'month' && (
        <TimeGrid days={days} byDay={byDay} todayKey={todayKey} teacher={teacher} onRemove={removeEvent} wide={view === 'day'}
          onCreate={teacher && courses.length > 0 ? (day, time) => setCreating({ day, time }) : undefined} />
      )}

      {creating && <NewEvent courses={courses} initial={creating} onClose={() => setCreating(null)} onCreated={() => { setCreating(null); toast('Evento creado'); load() }} />}
    </>
  )
}

function ItemLine({ it, teacher, onRemove }: { it: CalendarItem; teacher: boolean; onRemove: (it: CalendarItem) => void }) {
  return (
    <div className="agenda-item" style={{ ['--c' as string]: it.courseColor }}>
      <span className="bar-v" aria-hidden="true" />
      <span className="faint" style={{ marginTop: 2 }} aria-hidden="true">{it.source === 'ASSIGNMENT' ? <ClipboardList size={16} /> : <CalendarClock size={16} />}</span>
      <div className="grow" style={{ minWidth: 0 }}>
        <Link to={`/courses/${it.courseId}/${it.source === 'ASSIGNMENT' ? 'assignments' : 'stream'}`}><strong>{it.title}</strong></Link>
        <div className="faint" style={{ fontSize: 12 }}>{it.courseTitle} · {it.source === 'ASSIGNMENT' ? `Entrega ${fmtTime(it.at)}` : `${it.eventKind ? KIND_LABEL[it.eventKind] : ''} ${fmtTime(it.at)}`}</div>
        {it.detail && <div className="muted" style={{ fontSize: 12 }}>{it.detail}</div>}
      </div>
      {teacher && it.source === 'EVENT' && <button className="ghost icon small danger" onClick={() => onRemove(it)} aria-label={`Eliminar evento ${it.title}`}><X size={14} aria-hidden="true" /></button>}
    </div>
  )
}

function MonthView({ days, anchor, byDay, selected, todayKey, onSelect, teacher, onRemove, canCreate, onCreate }: {
  days: Date[]; anchor: Date; byDay: Map<string, CalendarItem[]>; selected: string; todayKey: string; onSelect: (k: string) => void
  teacher: boolean; onRemove: (it: CalendarItem) => void; canCreate: boolean; onCreate: () => void
}) {
  const dayItems = byDay.get(selected) ?? []
  const monthLabel = month.format(anchor)
  return (
    <div className="split">
      <table className="cal">
        <caption className="sr-only">Calendario de {monthLabel}</caption>
        <thead><tr>{DAYS.map(([short, long]) => <th key={short} scope="col"><abbr title={long} style={{ textDecoration: 'none' }}>{short}</abbr></th>)}</tr></thead>
        <tbody>
          {Array.from({ length: 6 }, (_, w) => (
            <tr key={w}>
              {days.slice(w * 7, w * 7 + 7).map(d => {
                const k = localKey(d)
                const list = byDay.get(k) ?? []
                const cls = ['cal-d', d.getMonth() !== anchor.getMonth() ? 'out' : '', k === todayKey ? 'today' : '', k === selected ? 'sel' : ''].join(' ')
                return (
                  <td key={k}>
                    <button className={cls} onClick={() => onSelect(k)} aria-pressed={k === selected}>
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
        <h2 id="dia-h" className="section-title cap" style={{ textTransform: 'none', fontFamily: 'var(--font)', letterSpacing: 0, fontSize: 14 }}>{cap(longDay.format(parseKey(selected)))}</h2>
        <div className="card" style={{ borderTop: 0 }}>
          {dayItems.length === 0 && <p className="muted">Nada programado este día.</p>}
          {dayItems.map(it => <ItemLine key={it.id} it={it} teacher={teacher} onRemove={onRemove} />)}
          {canCreate && <button style={{ marginTop: 'var(--sp-sm)' }} onClick={onCreate}><Plus size={15} aria-hidden="true" />Añadir evento este día</button>}
        </div>
      </aside>
    </div>
  )
}

/** Rejilla horaria para la semana (7 columnas) y el día (1 columna). Es una tabla: cabeceras de columna (día) y de fila (hora). */
function TimeGrid({ days, byDay, todayKey, teacher, onRemove, wide, onCreate }: {
  days: Date[]; byDay: Map<string, CalendarItem[]>; todayKey: string; teacher: boolean; onRemove: (it: CalendarItem) => void; wide: boolean
  onCreate?: (day: string, time: string) => void
}) {
  const all = days.flatMap(d => byDay.get(localKey(d)) ?? [])
  const hours = all.map(it => new Date(it.at).getHours())
  const start = Math.min(8, ...hours), end = Math.max(18, ...hours)
  const rows = Array.from({ length: end - start + 1 }, (_, i) => start + i)
  const total = all.length
  return (
    <>
      <p className="sr-only" aria-live="polite">{total === 0 ? 'No hay elementos en este periodo.' : `${total} ${total === 1 ? 'elemento' : 'elementos'} en este periodo.`}</p>
      <div className="wk-wrap">
        <table className={`wk${wide ? ' day' : ''}`}>
          <caption className="sr-only">{wide ? 'Agenda del día por horas' : 'Agenda de la semana por horas'}</caption>
          <thead><tr>
            <td aria-hidden="true" className="wk-corner" />
            {days.map(d => {
              const k = localKey(d)
              return (
                <th key={k} scope="col" className={k === todayKey ? 'today' : ''}>
                  <span className="dow">{DAYS[(d.getDay() + 6) % 7]![0]}</span>
                  <span className="dnum">{d.getDate()}</span>
                  <span className="sr-only">{longDay.format(d)}</span>
                </th>
              )
            })}
          </tr></thead>
          <tbody>
            {rows.map(h => (
              <tr key={h}>
                <th scope="row">{String(h).padStart(2, '0')}:00</th>
                {days.map(d => {
                  const k = localKey(d)
                  const list = (byDay.get(k) ?? []).filter(it => new Date(it.at).getHours() === h)
                  return (
                    <td key={k} className={`${k === todayKey ? 'today ' : ''}${onCreate ? 'can-add' : ''}`}
                      onClick={e => { if (onCreate && e.target === e.currentTarget) onCreate(k, `${String(h).padStart(2, '0')}:00`) }}>
                      {list.map(it => (
                        <div key={it.id} className="ev" style={{ ['--c' as string]: it.courseColor }}>
                          <Link to={`/courses/${it.courseId}/${it.source === 'ASSIGNMENT' ? 'assignments' : 'stream'}`} title={`${it.title} · ${it.courseTitle}`}>
                            <span className="ev-time">{fmtTime(it.at)}</span> <span className="ev-title">{it.title}</span>
                            {wide && <span className="ev-sub">{it.courseTitle} · {it.source === 'ASSIGNMENT' ? 'Entrega' : it.eventKind ? KIND_LABEL[it.eventKind] : ''}{it.detail ? ` · ${it.detail}` : ''}</span>}
                          </Link>
                          {teacher && it.source === 'EVENT' && <button className="ghost icon small danger" onClick={() => onRemove(it)} aria-label={`Eliminar evento ${it.title}`}><X size={12} aria-hidden="true" /></button>}
                        </div>
                      ))}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function NewEvent({ courses, initial, onClose, onCreated }: { courses: Course[]; initial: { day: string; time: string }; onClose: () => void; onCreated: () => void }) {
  const [courseId, setCourseId] = useState(courses[0]!.id)
  const [title, setTitle] = useState('')
  const [day, setDay] = useState(initial.day)
  const [time, setTime] = useState(initial.time)
  const [kind, setKind] = useState<EventKind>('EXAM')
  const [touched, setTouched] = useState(false)
  const { busy, error, run } = useAction()
  const titleErr = title.trim() ? null : 'Escribe un título'
  const dateErr = day && time ? null : 'Indica la fecha y la hora'

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setTouched(true)
    if (titleErr || dateErr) return
    const startsAt = new Date(`${day}T${time}:00`).toISOString()
    if (await run(() => api.createEvent(courseId, { title: title.trim(), description: '', startsAt, kind }))) onCreated()
  }
  return (
    <Modal title="Nuevo evento" onClose={onClose}>
      <form className="form-grid" onSubmit={e => void submit(e)} noValidate style={{ marginTop: 'var(--sp-sm)' }}>
        <Field label="Clase" required>{p => <select {...p} value={courseId} onChange={e => setCourseId(Number(e.target.value))}>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select>}</Field>
        <Field label="Título" required error={touched ? titleErr : null}>{p => <input {...p} value={title} onChange={e => setTitle(e.target.value)} maxLength={150} placeholder="Examen del tema 4" />}</Field>
        <div className="row nowrap" style={{ gap: 'var(--sp-md)' }}>
          <div className="grow"><Field label="Fecha" required error={touched ? dateErr : null}>{p => <input {...p} type="date" value={day} onChange={e => setDay(e.target.value)} />}</Field></div>
          <div className="grow"><Field label="Hora" required>{p => <input {...p} type="time" value={time} onChange={e => setTime(e.target.value)} />}</Field></div>
        </div>
        <Field label="Tipo">{p => <select {...p} value={kind} onChange={e => setKind(e.target.value as EventKind)}>{(Object.keys(KIND_LABEL) as EventKind[]).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>}</Field>
        <ErrorText error={error} />
        <div className="row" style={{ justifyContent: 'flex-end', gap: 'var(--sp-sm)' }}>
          <button type="button" onClick={onClose}>Cancelar</button>
          <button className="primary" type="submit" disabled={busy}>{busy ? 'Creando…' : 'Crear evento'}</button>
        </div>
      </form>
    </Modal>
  )
}
