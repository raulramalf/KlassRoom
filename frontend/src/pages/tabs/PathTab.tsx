import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Check, Lock } from 'lucide-react'
import { api, type PathStep } from '../../lib/api'
import { Empty, ErrorText, Spinner, StepBadge, useAction } from '../../components/ui'

export default function PathTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [steps, setSteps] = useState<PathStep[] | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [threshold, setThreshold] = useState(70)
  const { busy, error, run } = useAction()

  const load = useCallback(() => { api.path(courseId).then(setSteps) }, [courseId])
  useEffect(load, [load])

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => api.addCompetency(courseId, title, description, threshold))) { setTitle(''); setDescription(''); load() }
  }

  if (!steps) return <Spinner />
  return (
    <div className="stack" style={{ gap: 22 }}>
      {teacher && (
        <form className="card row" style={{ alignItems: 'end' }} onSubmit={add}>
          <label style={{ flex: 2, minWidth: 180 }}>Nueva competencia<input value={title} onChange={e => setTitle(e.target.value)} required maxLength={150} placeholder="Ecuaciones lineales" /></label>
          <label style={{ flex: 3, minWidth: 200 }}>Descripción<input value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} /></label>
          <label style={{ width: 110 }}>Dominio (%)<input type="number" min={1} max={100} value={threshold} onChange={e => setThreshold(Number(e.target.value))} /></label>
          <button className="primary" disabled={busy}>Añadir a la ruta</button>
          <div style={{ flexBasis: '100%' }}><ErrorText error={error} /></div>
        </form>
      )}

      {steps.length === 0 ? <Empty>{teacher ? 'Define las competencias del curso. Se desbloquean en orden.' : 'El profesor aún no ha definido la ruta.'}</Empty> : (
        <ol className="path" style={{ listStyle: 'none', margin: 0 }}>
          {steps.map((s, i) => (
            <li key={s.id} className={`step ${teacher ? 'UNLOCKED' : s.status}`}>
              <span className="step-dot">{s.status === 'MASTERED' && !teacher ? <Check size={15} /> : s.status === 'LOCKED' && !teacher ? <Lock size={13} /> : i + 1}</span>
              <div className="card stack" style={{ gap: 8 }}>
                <div className="row between"><h2>{s.title}</h2>{!teacher && <StepBadge status={s.status} />}</div>
                {s.description && <p className="muted">{s.description}</p>}
                <div className="row between faint">
                  <span>{s.assignmentCount} {s.assignmentCount === 1 ? 'tarea' : 'tareas'} · dominio al {s.masteryThreshold}%</span>
                  {!teacher && s.status === 'LOCKED' && <span>Domina la anterior para desbloquear</span>}
                  {!teacher && s.status === 'IN_PROGRESS' && <span>Refuerza esta competencia para avanzar</span>}
                </div>
                {!teacher && s.scorePercent !== null && (
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <div className="bar" style={{ flex: 1 }} title={`${s.scorePercent}%`}>
                      <span style={{ width: `${Math.min(100, s.scorePercent)}%` }} />
                      <i className="mark-line" style={{ left: `${s.masteryThreshold}%` }} />
                    </div>
                    <strong>{s.scorePercent}%</strong>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
