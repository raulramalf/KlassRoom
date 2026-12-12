import { useCallback, useEffect, useState } from 'react'
import { api, type ImportResult, type People } from '../../lib/api'
import { useToast } from '../../lib/toast'
import { useConfirm } from '../../lib/confirm'
import { Avatar, ErrorText, Spinner, useAction } from '../../components/ui'

export default function PeopleTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [data, setData] = useState<People | null>(null)
  const [online, setOnline] = useState<Set<number>>(new Set())
  const [emails, setEmails] = useState('')
  const [result, setResult] = useState<ImportResult | null>(null)
  const imp = useAction()
  const toast = useToast()
  const confirm = useConfirm()
  const load = useCallback(() => { api.people(courseId).then(setData) }, [courseId])
  useEffect(load, [load])
  useEffect(() => {
    const poll = () => api.online(courseId).then(ids => setOnline(new Set(ids))).catch(() => {})
    poll()
    const id = setInterval(poll, 30000)
    return () => clearInterval(id)
  }, [courseId])

  const runImport = async () => {
    const list = emails.split(/[\s,;]+/).map(e => e.trim()).filter(Boolean)
    if (list.length === 0) return
    const r = await imp.run(() => api.importStudents(courseId, list))
    if (r) { setResult(r); setEmails(''); load(); if (r.enrolled.length) toast(`${r.enrolled.length} alumnos añadidos`) }
  }

  if (!data) return <Spinner />
  return (
    <div className="stack" style={{ gap: 22, maxWidth: 720 }}>
      <section className="stack" style={{ gap: 8 }}>
        <h2 className="section-title">Profesor</h2>
        <div className="card row"><Avatar name={data.teacher.name} userId={data.teacher.id} size="lg" presence={online.has(data.teacher.id) ? 'online' : 'off'} /><div><strong>{data.teacher.name}</strong><div className="muted" style={{ fontSize: 12 }}>{data.teacher.email}</div></div></div>
      </section>
      {teacher && (
        <section className="card stack">
          <h2>Añadir alumnos por correo</h2>
          <p className="muted">Pega los correos (separados por comas, espacios o líneas). Solo se añaden quienes ya tienen cuenta de alumno; no se crean cuentas.</p>
          <textarea value={emails} onChange={e => setEmails(e.target.value)} placeholder="ana@colegio.es, luis@colegio.es" aria-label="Correos de los alumnos" />
          <ErrorText error={imp.error} />
          <div><button className="primary" onClick={runImport} disabled={imp.busy || !emails.trim()}>Añadir al curso</button></div>
          {result && (
            <div className="stack" style={{ gap: 4 }}>
              <span>Añadidos: <strong>{result.enrolled.length}</strong> · Ya estaban: <strong>{result.alreadyIn}</strong></span>
              {result.notFound.length > 0 && <span className="muted">Sin cuenta de alumno ({result.notFound.length}): {result.notFound.join(', ')}. Pídeles que se registren y se unan con el código del curso.</span>}
            </div>
          )}
        </section>
      )}
      <section className="stack" style={{ gap: 8 }}>
        <h2 className="section-title">Compañeros · {data.students.length}</h2>
        <div className="card flush">
          {data.students.length === 0 && <p className="muted" style={{ padding: 18 }}>Todavía no hay alumnos. Comparte el código del curso.</p>}
          {data.students.map(s => (
            <div key={s.id} className="todo-item" style={{ cursor: 'default' }}>
              <Avatar name={s.name} userId={s.id} presence={online.has(s.id) ? 'online' : 'off'} />
              <div className="grow"><div>{s.name}{online.has(s.id) && <span className="sr-only">, en línea</span>}</div>{teacher && <small className="faint">{s.email}</small>}</div>
              {teacher && <button className="ghost small danger" onClick={async () => {
                if (!(await confirm({ title: 'Quitar del curso', danger: true, confirmLabel: 'Quitar', message: <>¿Quitar a <strong>{s.name}</strong> del curso? Sus entregas se conservan.</> }))) return
                await api.removeStudent(courseId, s.id); toast('Alumno eliminado del curso'); load()
              }}>Quitar</button>}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
