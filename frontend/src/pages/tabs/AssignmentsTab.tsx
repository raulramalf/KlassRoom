import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Lock } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { api, type Assignment, type Attachment, type PathStep, type Submission } from '../../lib/api'
import { fmtDate, isOverdue } from '../../lib/format'
import { AttachmentList, FilePicker } from '../../components/Attachments'
import { Empty, ErrorText, Spinner, useAction } from '../../components/ui'

function statusOf(a: Assignment): { label: string; cls: string } {
  const sub = a.submission
  if (a.locked) return { label: 'Bloqueada', cls: '' }
  if (sub?.grade != null) return { label: `${sub.grade}/${a.maxPoints}`, cls: 'ok' }
  if (sub) return { label: 'Entregada', cls: 'warn' }
  if (isOverdue(a.dueDate)) return { label: 'Vencida', cls: 'danger' }
  return { label: 'Pendiente', cls: 'brand' }
}

export default function AssignmentsTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [items, setItems] = useState<Assignment[] | null>(null)
  const [comps, setComps] = useState<PathStep[]>([])
  const [params] = useSearchParams()
  const wanted = Number(params.get('tarea')) || null
  const [selected, setSelected] = useState<number | 'new' | null>(teacher && params.get('nueva') ? 'new' : wanted)
  const load = useCallback(() => {
    api.assignments(courseId).then(list => {
      setItems(list)
      // Al entrar se abre la primera tarea que requiere atención (alumno) o la primera de la lista.
      setSelected(cur => cur ?? (teacher ? list[0]?.id ?? null : (list.find(a => !a.submission && !a.locked) ?? list[0])?.id ?? null))
    })
    if (teacher) api.path(courseId).then(setComps)
  }, [courseId, teacher])
  useEffect(load, [load])

  if (!items) return <Spinner />
  const current = typeof selected === 'number' ? items.find(a => a.id === selected) : undefined

  return (
    <div className="md">
      <nav className="md-list" aria-label="Tareas del curso">
        <div className="md-list-head">
          <span className="eyebrow" style={{ margin: 0 }}>{items.length} {items.length === 1 ? 'tarea' : 'tareas'}</span>
          {teacher && <button className="small primary" onClick={() => setSelected('new')}>Nueva tarea</button>}
        </div>
        {items.length === 0 && <p className="muted" style={{ padding: 16 }}>No hay tareas todavía.</p>}
        {items.map(a => {
          const st = statusOf(a)
          return (
            <button key={a.id} className="md-item" aria-current={selected === a.id ? 'true' : undefined} onClick={() => setSelected(a.id)}>
              <span className="grow" style={{ minWidth: 0 }}>
                <span className="t">{a.title}</span>
                <small>{a.competencyTitle ? `${a.competencyTitle} · ` : ''}Entrega {fmtDate(a.dueDate)}</small>
              </span>
              {!teacher && <span className={`badge ${st.cls}`}>{st.label}</span>}
              {teacher && isOverdue(a.dueDate) && <span className="badge">Cerrada</span>}
            </button>
          )
        })}
      </nav>

      <section className="md-detail" aria-label="Detalle de la tarea">
        {selected === 'new' ? (
          <NewAssignment courseId={courseId} comps={comps} onCreated={() => { setSelected(null); load() }} />
        ) : current ? (
          <>
            <div>
              <p className="eyebrow">Tarea</p>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700 }}>{current.title}</h2>
            </div>
            <dl className="meta-row">
              <div><dt>Entrega</dt><dd>{fmtDate(current.dueDate)}</dd></div>
              <div><dt>Puntos</dt><dd className="mono">{current.maxPoints}</dd></div>
              {current.competencyTitle && <div><dt>Competencia</dt><dd>{current.competencyTitle}</dd></div>}
              {!teacher && <div><dt>Estado</dt><dd><span className={`badge ${statusOf(current).cls}`}>{statusOf(current).label}</span></dd></div>}
            </dl>
            {current.description && <p className="post-body">{current.description}</p>}
            <AttachmentList items={current.attachments} />
            <hr className="rule" />
            {teacher ? <SubmissionsPanel assignment={current} /> : <StudentPanel key={current.id} courseId={courseId} assignment={current} onChange={load} />}
          </>
        ) : (
          <Empty>{teacher ? 'Crea la primera tarea del curso.' : 'No hay tareas para mostrar.'}</Empty>
        )}
      </section>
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
    <form className="stack" onSubmit={submit}>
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
  const [open, setOpen] = useState(true)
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
