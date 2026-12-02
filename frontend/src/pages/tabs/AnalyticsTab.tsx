import { useEffect, useState } from 'react'
import { api, type Risk } from '../../lib/api'
import { Empty, RiskBadge, Spinner } from '../../components/ui'

export default function AnalyticsTab({ courseId }: { courseId: number }) {
  const [rows, setRows] = useState<Risk[] | null>(null)
  useEffect(() => { api.risk(courseId).then(setRows) }, [courseId])

  if (!rows) return <Spinner />
  if (rows.length === 0) return <Empty>Aún no hay alumnos matriculados.</Empty>
  return (
    <div className="stack">
      <p className="muted">
        Ordenados de mayor a menor riesgo. El indicador combina tareas vencidas sin entregar, nota media frente al 70% e inactividad.
        Es una heurística explicable, no un veredicto: úsala para decidir a quién escribir primero.
      </p>
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table>
          <caption className="sr-only">Riesgo de abandono por alumno, de mayor a menor</caption>
          <thead><tr><th scope="col">Alumno</th><th scope="col">Riesgo</th><th scope="col">Nota media</th><th scope="col">Sin entregar</th><th scope="col">Motivos</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.studentId}>
                <td><strong>{r.studentName}</strong></td>
                <td><div className="row"><RiskBadge level={r.level} /><span className="faint">{r.riskScore}</span></div></td>
                <td>{r.avgGradePercent === null ? '—' : `${r.avgGradePercent}%`}</td>
                <td>{r.missingCount} / {r.overdueCount}</td>
                <td className="muted">{r.factors.length ? r.factors.join(' · ') : 'Sin señales de alerta'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
