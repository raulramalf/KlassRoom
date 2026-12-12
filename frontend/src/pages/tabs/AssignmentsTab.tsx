import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Lock, Plus, Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { api, type Assignment, type Attachment, type PathStep, type RubricCriterion, type Submission } from '../../lib/api'
import { fmtDate, fmtDateTime, isOverdue } from '../../lib/format'
import { AttachmentList, FilePicker } from '../../components/Attachments'
import { Field } from '../../components/kit'
import { RichEditor, RichText } from '../../components/rich'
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
              <div><dt>Entregas tardías</dt><dd>{current.allowLate ? 'Permitidas' : 'No permitidas'}</dd></div>
              {current.competencyTitle && <div><dt>Competencia</dt><dd>{current.competencyTitle}</dd></div>}
              {!teacher && <div><dt>Estado</dt><dd><span className={`badge ${statusOf(current).cls}`}>{statusOf(current).label}</span></dd></div>}
            </dl>
            {current.description && <RichText text={current.description} className="post-body" />}
            {current.rubric.length > 0 && <RubricView rubric={current.rubric} scores={current.submission?.rubricScores ?? null} />}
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
  const [allowLate, setAllowLate] = useState(true)
  const [useRubric, setUseRubric] = useState(false)
  const [rubric, setRubric] = useState<RubricCriterion[]>([{ title: '', points: 5 }, { title: '', points: 5 }])
  const [files, setFiles] = useState<Attachment[]>([])
  const [touched, setTouched] = useState(false)
  const { busy, error, run } = useAction()

  const rubricTotal = rubric.reduce((n, c) => n + (Number.isFinite(c.points) ? c.points : 0), 0)
  const errs = {
    title: title.trim() ? null : 'Escribe el título de la tarea',
    due: due ? null : 'Indica la fecha límite',
    points: !useRubric && !(points >= 1 && points <= 1000) ? 'Entre 1 y 1000 puntos' : null,
    rubric: useRubric && (rubric.some(c => !c.title.trim() || !(c.points >= 1)) ? 'Cada criterio necesita un nombre y al menos 1 punto' : rubricTotal > 1000 ? 'La suma no puede superar 1000 puntos' : null),
  }
  const setCrit = (i: number, patch: Partial<RubricCriterion>) => setRubric(r => r.map((c, j) => j === i ? { ...c, ...patch } : c))

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setTouched(true)
    if (errs.title || errs.due || errs.points || errs.rubric) return
    const ok = await run(() => api.createAssignment(courseId, {
      title: title.trim(), description, competencyId: comp ? Number(comp) : null, attachmentIds: files.map(f => f.id), allowLate,
      dueDate: new Date(due).toISOString(),
      ...(useRubric ? { maxPoints: rubricTotal, rubric: rubric.map(c => ({ title: c.title.trim(), points: c.points })) } : { maxPoints: points }),
    }))
    if (ok) onCreated()
  }
  return (
    <form onSubmit={e => void submit(e)} noValidate>
      <p className="eyebrow">Nueva tarea</p>
      <section className="form-section" aria-labelledby="fs-info">
        <h3 id="fs-info">Información</h3>
        <Field label="Título" required error={touched ? errs.title : null}>{p => <input {...p} value={title} onChange={e => setTitle(e.target.value)} maxLength={150} />}</Field>
        <div className="row" style={{ alignItems: 'start', gap: 'var(--sp-md)' }}>
          <div style={{ minWidth: 200, flex: 1 }}><Field label="Fecha límite" required error={touched ? errs.due : null}>{p => <input {...p} type="datetime-local" value={due} onChange={e => setDue(e.target.value)} />}</Field></div>
          <div style={{ minWidth: 200, flex: 1 }}><Field label="Competencia">{p => <select {...p} value={comp} onChange={e => setComp(e.target.value)}><option value="">Sin competencia</option>{comps.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select>}</Field></div>
        </div>
        <Field label="Instrucciones">{p => <RichEditor id={p.id} label="Instrucciones" value={description} onChange={setDescription} placeholder="Explica qué hay que hacer y cómo se valorará." />}</Field>
        <FilePicker courseId={courseId} value={files} onChange={setFiles} />
      </section>

      <section className="form-section" aria-labelledby="fs-score">
        <h3 id="fs-score">Puntuación</h3>
        <label className="check-row"><input type="checkbox" checked={useRubric} onChange={e => setUseRubric(e.target.checked)} />
          <span>Evaluar con una rúbrica<small>Define criterios con sus puntos; al calificar, puntuarás cada uno y la nota será la suma.</small></span></label>
        {!useRubric ? (
          <div style={{ maxWidth: 160 }}><Field label="Puntos" required error={touched ? errs.points : null}>{p => <input {...p} type="number" min={1} max={1000} value={points} onChange={e => setPoints(Number(e.target.value))} />}</Field></div>
        ) : (
          <div className="rubric-edit" role="group" aria-label="Criterios de la rúbrica">
            {rubric.map((c, i) => (
              <div key={i} className="rubric-row">
                <input aria-label={`Nombre del criterio ${i + 1}`} placeholder={`Criterio ${i + 1} (por ejemplo, Argumentación)`} value={c.title} maxLength={100} onChange={e => setCrit(i, { title: e.target.value })} />
                <input aria-label={`Puntos del criterio ${i + 1}`} type="number" min={1} max={1000} value={c.points} onChange={e => setCrit(i, { points: Number(e.target.value) })} />
                <button type="button" className="ghost icon small danger" aria-label={`Quitar el criterio ${i + 1}`} disabled={rubric.length <= 1} onClick={() => setRubric(r => r.filter((_, j) => j !== i))}><Trash2 size={15} aria-hidden="true" /></button>
              </div>
            ))}
            <div className="row between">
              <button type="button" className="small" disabled={rubric.length >= 10} onClick={() => setRubric(r => [...r, { title: '', points: 5 }])}><Plus size={14} aria-hidden="true" />Añadir criterio</button>
              <span className="rubric-total" style={{ border: 0, padding: 0 }}>Total: {rubricTotal} puntos</span>
            </div>
            {touched && errs.rubric && <small className="field-error" role="alert">{errs.rubric}</small>}
          </div>
        )}
      </section>

      <section className="form-section" aria-labelledby="fs-sub">
        <h3 id="fs-sub">Entrega</h3>
        <label className="check-row"><input type="checkbox" checked={allowLate} onChange={e => setAllowLate(e.target.checked)} />
          <span>Permitir entregas tardías<small>Si lo desactivas, el alumnado no podrá entregar ni modificar su trabajo después de la fecha límite.</small></span></label>
      </section>

      <div className="row between"><ErrorText error={error} /><button className="primary" type="submit" disabled={busy}>{busy ? 'Publicando…' : 'Publicar tarea'}</button></div>
    </form>
  )
}

/** Rúbrica en modo lectura: criterios, puntos máximos y, si la entrega está calificada, los puntos obtenidos. */
function RubricView({ rubric, scores }: { rubric: RubricCriterion[]; scores: number[] | null }) {
  const total = rubric.reduce((n, c) => n + c.points, 0)
  const got = scores ? scores.reduce((n, v) => n + v, 0) : null
  return (
    <div>
      <h3 style={{ fontSize: 15, margin: '0 0 6px' }}>Rúbrica</h3>
      <table className="rubric-table">
        <caption className="sr-only">Criterios de evaluación de la tarea</caption>
        <thead><tr><th scope="col">Criterio</th>{scores && <th scope="col" className="num">Obtenido</th>}<th scope="col" className="num">Máximo</th></tr></thead>
        <tbody>{rubric.map((c, i) => <tr key={i}><td>{c.title}</td>{scores && <td className="num">{scores[i] ?? '—'}</td>}<td className="num">{c.points}</td></tr>)}</tbody>
        <tfoot><tr><td>Total</td>{scores && <td className="num">{got}</td>}<td className="num">{total}</td></tr></tfoot>
      </table>
    </div>
  )
}

function StudentPanel({ courseId, assignment: a, onChange }: { courseId: number; assignment: Assignment; onChange: () => void }) {
  const s = a.submission
  const [content, setContent] = useState(s?.content ?? '')
  const [files, setFiles] = useState<Attachment[]>(s?.attachments ?? [])
  const { busy, error, run } = useAction()

  if (a.locked) return <p className="muted row"><Lock size={15} />Bloqueada: domina primero la competencia anterior.</p>
  const closed = !a.allowLate && isOverdue(a.dueDate)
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
      {s && <span className="badge warn" style={{ width: 'fit-content' }}>Entregada el {fmtDateTime(s.submittedAt)} · pendiente de corrección</span>}
      {closed && <p className="field-error" role="alert">El plazo ha terminado y esta tarea no admite entregas tardías.</p>}
      <textarea value={content} onChange={e => setContent(e.target.value)} maxLength={10000} placeholder="Escribe tu respuesta o adjunta un archivo…" aria-label="Respuesta" disabled={closed} />
      <FilePicker courseId={courseId} value={files} onChange={setFiles} />
      <div className="row between"><ErrorText error={error} /><button className="primary" disabled={busy || closed || (!content.trim() && files.length === 0)}>{s ? 'Actualizar entrega' : 'Entregar'}</button></div>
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
      {open && (subs === null ? <Spinner /> : subs.length === 0 ? <p className="muted">Sin entregas todavía.</p> : subs.map(s => <GradeRow key={s.id} s={s} max={a.maxPoints} rubric={a.rubric} onSaved={load} />))}
    </div>
  )
}

function GradeRow({ s, max, rubric, onSaved }: { s: Submission; max: number; rubric: RubricCriterion[]; onSaved: () => void }) {
  const [grade, setGrade] = useState(s.grade?.toString() ?? '')
  const [scores, setScores] = useState<string[]>(() => rubric.map((_, i) => s.rubricScores?.[i]?.toString() ?? ''))
  const [feedback, setFeedback] = useState(s.feedback ?? '')
  const { busy, error, run } = useAction()
  const byRubric = rubric.length > 0
  const total = scores.reduce((n, v) => n + (Number(v) || 0), 0)
  const complete = !byRubric || scores.every((v, i) => v !== '' && Number(v) >= 0 && Number(v) <= rubric[i]!.points)
  return (
    <form className="card stack" style={{ background: 'var(--input-bg)', gap: 8 }}
      onSubmit={async e => { e.preventDefault(); if (await run(() => byRubric ? api.grade(s.id, null, feedback, scores.map(Number)) : api.grade(s.id, Number(grade), feedback))) onSaved() }}>
      <div className="row between"><strong>{s.studentName}</strong><span className="faint">{fmtDate(s.submittedAt)}</span></div>
      {s.content && <p className="msg-body">{s.content}</p>}
      <AttachmentList items={s.attachments} />
      {byRubric ? (
        <div className="rubric-edit" role="group" aria-label={`Puntuación de ${s.studentName}`}>
          {rubric.map((c, i) => (
            <div key={i} className="rubric-row" style={{ gridTemplateColumns: 'minmax(0, 1fr) 120px' }}>
              <label htmlFor={`sc-${s.id}-${i}`} style={{ fontWeight: 500, color: 'var(--text)' }}>{c.title}</label>
              <input id={`sc-${s.id}-${i}`} type="number" min={0} max={c.points} value={scores[i]} aria-label={`${c.title}, máximo ${c.points}`} placeholder={`/ ${c.points}`}
                onChange={e => setScores(sc => sc.map((v, j) => j === i ? e.target.value : v))} required />
            </div>
          ))}
          <div className="rubric-total"><span>Nota</span><span>{total} / {max}</span></div>
        </div>
      ) : (
        <div style={{ width: 110 }}><label>Nota (/{max})<input type="number" min={0} max={max} value={grade} onChange={e => setGrade(e.target.value)} required /></label></div>
      )}
      <div className="row" style={{ alignItems: 'end' }}>
        <label style={{ flex: 1, minWidth: 180 }}>Feedback<input value={feedback} onChange={e => setFeedback(e.target.value)} maxLength={2000} /></label>
        <button className="primary small" disabled={busy || !complete}>{s.grade != null ? 'Actualizar' : 'Calificar'}</button>
      </div>
      <ErrorText error={error} />
    </form>
  )
}
