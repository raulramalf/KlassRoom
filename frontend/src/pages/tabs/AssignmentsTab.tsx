import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Lock } from 'lucide-react'
import { api, type Assignment, type Attachment, type PathStep, type Submission } from '../../lib/api'
import { fmtDate, isOverdue } from '../../lib/format'
import { AttachmentList, FilePicker } from '../../components/Attachments'
import { Empty, ErrorText, Spinner, useAction } from '../../components/ui'

export default function AssignmentsTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [items, setItems] = useState<Assignment[] | null>(null)
  const [comps, setComps] = useState<PathStep[]>([])
  const load = useCallback(() => {
    api.assignments(courseId).then(setItems)
    if (teacher) api.path(courseId).then(setComps)
  }, [courseId, teacher])
  useEffect(load, [load])

  if (!items) return <Spinner />
  return (
    <div className="stack" style={{ gap: 18 }}>
      {teacher && <NewAssignment courseId={courseId} comps={comps} onCreated={load} />}
      {items.length === 0 ? <Empty>No hay tareas todavía.</Empty> : items.map(a => (
        <div key={a.id} className="card stack">
          <div className="row between">
            <h2>{a.title}</h2>
            <div className="row">
              {a.competencyTitle && <span className="badge">{a.competencyTitle}</span>}
              <span className={`badge ${isOverdue(a.dueDate) && !a.submission ? 'danger' : ''}`}>Entrega: {fmtDate(a.dueDate)}</span>
              <span className="badge">{a.maxPoints} pts</span>
            </div>
          </div>
          {a.description && <p className="muted">{a.description}</p>}
          <AttachmentList items={a.attachments} />
          {teacher ? <SubmissionsPanel assignment={a} /> : <StudentPanel courseId={courseId} assignment={a} onChange={load} />}
        </div>
      ))}
    </div>
  )
}

function NewAssignment({ courseId, comps, onCreated }: { courseId: number; comps: PathStep[]; onCreated: () => void }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [due, setDue] = useState('')
  const [points, setPoints] = useState(100)
  const [comp, setComp] = useState('')
  const [files, setFiles] = useState<Attachment[]>([])
  const { busy, error, run } = useAction()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await run(() => api.createAssignment(courseId, {
      title, description, maxPoints: points, competencyId: comp ? Number(comp) : null, attachmentIds: files.map(f => f.id),
      dueDate: new Date(due).toISOString(),
    }))
    if (ok) { setTitle(''); setDescription(''); setDue(''); setFiles([]); onCreated() }
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <div className="row" style={{ alignItems: 'end' }}>
        <label style={{ flex: 2, minWidth: 180 }}>Nueva tarea<input value={title} onChange={e => setTitle(e.target.value)} required maxLength={150} /></label>
        <label style={{ minWidth: 190 }}>Fecha límite<input type="datetime-local" value={due} onChange={e => setDue(e.target.value)} required /></label>
        <label style={{ width: 90 }}>Puntos<input type="number" min={1} max={1000} value={points} onChange={e => setPoints(Number(e.target.value))} /></label>
        <label style={{ minWidth: 180 }}>Competencia
          <select value={comp} onChange={e => setComp(e.target.value)}>
            <option value="">Sin competencia</option>
            {comps.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
      </div>
      <label>Enunciado<textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={4000} /></label>
      <FilePicker courseId={courseId} value={files} onChange={setFiles} />
      <div className="row between"><ErrorText error={error} /><button className="primary" disabled={busy}>Publicar tarea</button></div>
    </form>
  )
}

function StudentPanel({ courseId, assignment: a, onChange }: { courseId: number; assignment: Assignment; onChange: () => void }) {
  const s = a.submission
  const [content, setContent] = useState(s?.content ?? '')
  const [files, setFiles] = useState<Attachment[]>(s?.attachments ?? [])
  const { busy, error, run } = useAction()

  if (a.locked) return <p className="muted row"><Lock size={15} />Bloqueada: domina primero la competencia anterior.</p>
  if (s?.grade != null) {
    return (
      <div className="stack" style={{ gap: 6 }}>
        <div className="row"><span className="badge ok">Calificada</span><strong>{s.grade} / {a.maxPoints}</strong></div>
        {s.feedback && <p className="muted">“{s.feedback}”</p>}
        <AttachmentList items={s.attachments} />
      </div>
    )
  }
  return (
    <form className="stack" style={{ gap: 8 }} onSubmit={async e => { e.preventDefault(); if (await run(() => api.submit(a.id, content, files.map(f => f.id)))) onChange() }}>
      {s && <span className="badge warn" style={{ width: 'fit-content' }}>Entregada · pendiente de corrección</span>}
      <textarea value={content} onChange={e => setContent(e.target.value)} maxLength={10000} placeholder="Escribe tu respuesta o adjunta un archivo…" aria-label="Respuesta" />
      <FilePicker courseId={courseId} value={files} onChange={setFiles} />
      <div className="row between"><ErrorText error={error} /><button className="primary" disabled={busy || (!content.trim() && files.length === 0)}>{s ? 'Actualizar entrega' : 'Entregar'}</button></div>
    </form>
  )
}

function SubmissionsPanel({ assignment: a }: { assignment: Assignment }) {
  const [open, setOpen] = useState(false)
  const [subs, setSubs] = useState<Submission[] | null>(null)
  const load = useCallback(() => { api.submissions(a.id).then(setSubs) }, [a.id])
  useEffect(() => { if (open) load() }, [open, load])

  return (
    <div className="stack" style={{ gap: 8 }}>
      <button className="small" style={{ width: 'fit-content' }} onClick={() => setOpen(o => !o)}>{open ? 'Ocultar entregas' : 'Ver entregas'}</button>
      {open && (subs === null ? <Spinner /> : subs.length === 0 ? <p className="muted">Sin entregas todavía.</p> : subs.map(s => <GradeRow key={s.id} s={s} max={a.maxPoints} onSaved={load} />))}
    </div>
  )
}

function GradeRow({ s, max, onSaved }: { s: Submission; max: number; onSaved: () => void }) {
  const [grade, setGrade] = useState(s.grade?.toString() ?? '')
  const [feedback, setFeedback] = useState(s.feedback ?? '')
  const { busy, error, run } = useAction()
  return (
    <form className="card stack" style={{ background: 'var(--input-bg)', gap: 8 }}
      onSubmit={async e => { e.preventDefault(); if (await run(() => api.grade(s.id, Number(grade), feedback))) onSaved() }}>
      <div className="row between"><strong>{s.studentName}</strong><span className="faint">{fmtDate(s.submittedAt)}</span></div>
      {s.content && <p className="msg-body">{s.content}</p>}
      <AttachmentList items={s.attachments} />
      <div className="row" style={{ alignItems: 'end' }}>
        <label style={{ width: 110 }}>Nota (/{max})<input type="number" min={0} max={max} value={grade} onChange={e => setGrade(e.target.value)} required /></label>
        <label style={{ flex: 1, minWidth: 180 }}>Feedback<input value={feedback} onChange={e => setFeedback(e.target.value)} maxLength={2000} /></label>
        <button className="primary small" disabled={busy}>{s.grade != null ? 'Actualizar' : 'Calificar'}</button>
      </div>
      <ErrorText error={error} />
    </form>
  )
}
