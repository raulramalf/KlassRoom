import { useCallback, useEffect, useState } from 'react'
import { api, type AttendanceStatus, type AttendanceSummaryRow, type MyAttendance } from '../../lib/api'
import { localKey } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { Empty, ErrorText, Spinner, useAction } from '../../components/ui'

const OPTIONS: { key: AttendanceStatus; label: string; short: string }[] = [
  { key: 'PRESENT', label: 'Presente', short: 'P' },
  { key: 'LATE', label: 'Retraso', short: 'R' },
  { key: 'ABSENT', label: 'Falta', short: 'F' },
  { key: 'EXCUSED', label: 'Justificada', short: 'J' },
]
const LABEL = Object.fromEntries(OPTIONS.map(o => [o.key, o.label])) as Record<AttendanceStatus, string>
const BADGE: Record<AttendanceStatus, string> = { PRESENT: 'ok', LATE: 'warn', ABSENT: 'danger', EXCUSED: '' }
const longDate = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' })

export default function AttendanceTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  return teacher ? <Teacher courseId={courseId} /> : <Student courseId={courseId} />
}

function Teacher({ courseId }: { courseId: number }) {
  const [date, setDate] = useState(() => localKey(new Date()))
  const [state, setState] = useState<Record<number, { status: AttendanceStatus | null; note: string }> | null>(null)
  const [names, setNames] = useState<Record<number, string>>({})
  const [summary, setSummary] = useState<AttendanceSummaryRow[]>([])
  const { busy, error, run } = useAction()
  const toast = useToast()

  const loadSummary = useCallback(() => { api.attendanceSummary(courseId).then(setSummary) }, [courseId])
  useEffect(loadSummary, [loadSummary])
  useEffect(() => {
    setState(null)
    api.attendanceSheet(courseId, date).then(sheet => {
      setNames(Object.fromEntries(sheet.rows.map(r => [r.studentId, r.studentName])))
      setState(Object.fromEntries(sheet.rows.map(r => [r.studentId, { status: r.status, note: r.note ?? '' }])))
    })
  }, [courseId, date])

  if (!state) return <Spinner />
  const ids = Object.keys(state).map(Number)
  if (ids.length === 0) return <Empty>Todavía no hay alumnos en el curso.</Empty>

  const set = (id: number, patch: Partial<{ status: AttendanceStatus | null; note: string }>) =>
    setState(s => ({ ...s!, [id]: { ...s![id]!, ...patch } }))
  const markAll = () => setState(s => Object.fromEntries(Object.entries(s!).map(([id, v]) => [id, { ...v, status: v.status ?? 'PRESENT' }])))
  const pending = ids.filter(id => state[id]!.status === null).length

  const save = async () => {
    const entries = ids.filter(id => state[id]!.status !== null).map(id => ({ studentId: id, status: state[id]!.status!, note: state[id]!.note }))
    if (entries.length === 0) return
    if (await run(() => api.saveAttendance(courseId, date, entries))) { toast('Asistencia guardada'); loadSummary() }
  }

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="card stack">
        <div className="row between">
          <label style={{ width: 190 }}>Fecha<input type="date" value={date} max={localKey(new Date())} onChange={e => e.target.value && setDate(e.target.value)} /></label>
          <div className="row"><button onClick={markAll} disabled={pending === 0}>Marcar sin anotar como presentes</button><button className="primary" onClick={save} disabled={busy}>Guardar asistencia</button></div>
        </div>
        <ErrorText error={error} />
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Hoja de asistencia del día</caption>
            <tbody>
              {ids.map(id => (
                <tr key={id}>
                  <td style={{ minWidth: 150 }}>{names[id]}</td>
                  <td>
                    <div className="seg-att" role="group" aria-label={`Asistencia de ${names[id]}`}>
                      {OPTIONS.map(o => (
                        <button key={o.key} type="button" className={`${o.key}${state[id]!.status === o.key ? ' on' : ''}`} onClick={() => set(id, { status: o.key })} aria-pressed={state[id]!.status === o.key} title={o.label}>{o.short} <span className="faint">{o.label}</span></button>
                      ))}
                    </div>
                  </td>
                  <td><input value={state[id]!.note} onChange={e => set(id, { note: e.target.value })} placeholder="Nota (opcional)" maxLength={200} aria-label={`Nota de ${names[id]}`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pending > 0 && <p className="faint">{pending} sin anotar. Los alumnos con falta o retraso reciben una notificación.</p>}
      </div>

      <section className="stack" style={{ gap: 8 }}>
        <h2 className="section-title">Resumen del curso</h2>
        <div className="card flush table-wrap">
          <table>
            <caption className="sr-only">Resumen de asistencia por alumno</caption>
            <thead><tr><th scope="col">Alumno</th><th scope="col">Sesiones</th><th scope="col">Presente</th><th scope="col">Retrasos</th><th scope="col">Faltas</th><th scope="col">Justif.</th><th scope="col">Asistencia</th></tr></thead>
            <tbody>
              {summary.map(r => (
                <tr key={r.studentId}>
                  <td>{r.studentName}</td><td>{r.sessions}</td><td>{r.present}</td><td>{r.late}</td><td>{r.absent}</td><td>{r.excused}</td>
                  <td>{r.attendancePercent === null ? '—' : <span className={`badge ${r.attendancePercent >= 90 ? 'ok' : r.attendancePercent >= 75 ? 'warn' : 'danger'}`}>{r.attendancePercent}%</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="faint">La asistencia cuenta como presente los retrasos y las faltas justificadas: solo penalizan las faltas sin justificar.</p>
      </section>
    </div>
  )
}

function Student({ courseId }: { courseId: number }) {
  const [data, setData] = useState<MyAttendance | null>(null)
  useEffect(() => { api.myAttendance(courseId).then(setData) }, [courseId])
  if (!data) return <Spinner />
  if (data.sessions === 0) return <Empty>Tu profesor todavía no ha pasado lista en este curso.</Empty>

  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <div className="stats">
        <div className="stat" data-tilt="4"><strong>{data.attendancePercent === null ? '—' : `${data.attendancePercent}%`}</strong><span>Asistencia</span></div>
        <div className="stat" data-tilt="4"><strong>{data.absent}</strong><span>Faltas sin justificar</span></div>
        <div className="stat" data-tilt="4"><strong>{data.excused}</strong><span>Justificadas</span></div>
        <div className="stat" data-tilt="4"><strong>{data.late}</strong><span>Retrasos</span></div>
      </div>
      <div className="card flush">
        {data.items.map(i => (
          <div key={i.date} className="todo-item" style={{ cursor: 'default' }}>
            <div className="grow" style={{ textTransform: 'capitalize' }}>{longDate.format(new Date(i.date + 'T00:00:00'))}{i.note && <small className="faint"> · {i.note}</small>}</div>
            <span className={`badge ${BADGE[i.status]}`}>{LABEL[i.status]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
