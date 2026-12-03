import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type CellStatus, type Gradebook, type MyGrades } from '../../lib/api'
import { fmtDate } from '../../lib/format'
import { Empty, Spinner } from '../../components/ui'

const STATUS_LABEL: Record<CellStatus, string> = { GRADED: 'Calificada', SUBMITTED: 'Entregada', MISSING: 'Sin entregar', PENDING: 'Pendiente' }
const STATUS_BADGE: Record<CellStatus, string> = { GRADED: 'ok', SUBMITTED: 'warn', MISSING: 'danger', PENDING: '' }

export default function GradesTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  return teacher ? <Teacher courseId={courseId} /> : <Student courseId={courseId} />
}

function Teacher({ courseId }: { courseId: number }) {
  const [gb, setGb] = useState<Gradebook | null>(null)
  useEffect(() => { api.gradebook(courseId).then(setGb) }, [courseId])
  if (!gb) return <Spinner />
  if (gb.columns.length === 0 || gb.rows.length === 0) return <Empty>Necesitas al menos un alumno y una tarea para ver el libro de calificaciones.</Empty>

  return (
    <div className="stack">
      <div className="row between">
        <p className="muted">Media de la clase: <strong>{gb.classAveragePercent === null ? '—' : `${gb.classAveragePercent}%`}</strong>. Para calificar, ve a <Link to={`/courses/${courseId}/assignments`} style={{ textDecoration: 'underline' }}>Trabajo de clase</Link>.</p>
      </div>
      <div className="card flush table-wrap">
        <table className="gb">
          <caption className="sr-only">Libro de calificaciones: alumnos por tareas</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky">Alumno</th>
              {gb.columns.map(c => <th key={c.assignmentId} className="col" title={`${c.title} · ${c.maxPoints} pts · ${fmtDate(c.dueDate)}`}>{c.title}<div className="faint" style={{ textTransform: 'none', fontWeight: 400 }}>/{c.maxPoints}</div></th>)}
              <th scope="col" style={{ textAlign: 'center' }}>Media</th>
            </tr>
          </thead>
          <tbody>
            {gb.rows.map(r => (
              <tr key={r.studentId}>
                <td className="sticky"><strong style={{ fontWeight: 500 }}>{r.studentName}</strong></td>
                {r.cells.map(c => (
                  <td key={c.assignmentId} className={`cell ${c.status}`} title={STATUS_LABEL[c.status]}>
                    {c.status === 'GRADED' ? c.grade : c.status === 'SUBMITTED' ? 'Entregada' : c.status === 'MISSING' ? 'Falta' : '—'}
                  </td>
                ))}
                <td style={{ textAlign: 'center' }}>{r.averagePercent === null ? '—' : <span className={`badge ${r.averagePercent >= 70 ? 'ok' : r.averagePercent >= 50 ? 'warn' : 'danger'}`}>{r.averagePercent}%</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Student({ courseId }: { courseId: number }) {
  const [data, setData] = useState<MyGrades | null>(null)
  useEffect(() => { api.myGrades(courseId).then(setData) }, [courseId])
  if (!data) return <Spinner />

  return (
    <div className="stack" style={{ maxWidth: 820 }}>
      <div className="stats">
        <div className="stat" data-tilt="4"><strong>{data.averagePercent === null ? '—' : `${data.averagePercent}%`}</strong><span>Nota media</span></div>
        <div className="stat" data-tilt="4"><strong>{data.items.filter(i => i.status === 'GRADED').length}</strong><span>Calificadas</span></div>
        <div className="stat" data-tilt="4"><strong>{data.items.filter(i => i.status === 'MISSING').length}</strong><span>Sin entregar</span></div>
      </div>
      {data.items.length === 0 ? <Empty>Aún no hay tareas en este curso.</Empty> : (
        <div className="card flush">
          {data.items.map(i => (
            <div key={i.assignmentId} className="todo-item" style={{ cursor: 'default', alignItems: 'flex-start' }}>
              <div className="grow">
                <div>{i.title}</div>
                <small className="faint">{i.competencyTitle ? `${i.competencyTitle} · ` : ''}Entrega {fmtDate(i.dueDate)}</small>
                {i.feedback && <p className="muted" style={{ marginTop: 4 }}>“{i.feedback}”</p>}
              </div>
              {i.status === 'GRADED' ? <strong>{i.grade} / {i.maxPoints}</strong> : <span className={`badge ${STATUS_BADGE[i.status]}`}>{STATUS_LABEL[i.status]}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
