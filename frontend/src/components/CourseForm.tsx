import { useState, type FormEvent } from 'react'
import { api, type Course } from '../lib/api'
import { COURSE_COLORS } from '../lib/format'
import { useToast } from '../lib/toast'
import { ErrorText, Modal, useAction } from './ui'

/** Crear o editar un curso (profesor). */
export default function CourseForm({ course, onClose, onSaved }: { course?: Course; onClose: () => void; onSaved: (c: Course) => void }) {
  const [title, setTitle] = useState(course?.title ?? '')
  const [section, setSection] = useState(course?.section ?? '')
  const [description, setDescription] = useState(course?.description ?? '')
  const [color, setColor] = useState(course?.color ?? COURSE_COLORS[0]!)
  const { busy, error, run } = useAction()
  const toast = useToast()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const body = { title, description, color, section }
    const saved = await run(() => (course ? api.updateCourse(course.id, body) : api.createCourse(body)))
    if (saved) { toast(course ? 'Curso actualizado' : 'Curso creado'); onSaved(saved) }
  }

  return (
    <Modal title={course ? 'Ajustes del curso' : 'Crear curso'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label>Nombre del curso<input value={title} onChange={e => setTitle(e.target.value)} required maxLength={150} autoFocus placeholder="Matemáticas 3º ESO" /></label>
        <label>Grupo / aula<input value={section} onChange={e => setSection(e.target.value)} maxLength={80} placeholder="3ºA · Aula 12" /></label>
        <label>Descripción<textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} /></label>
        <div className="stack" style={{ gap: 6 }}>
          <span className="muted" style={{ fontSize: 12 }}>Color</span>
          <div className="swatches">
            {COURSE_COLORS.map(c => (
              <button key={c} type="button" className={`swatch${c === color ? ' on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Color ${c}`} aria-pressed={c === color} />
            ))}
          </div>
        </div>
        <ErrorText error={error} />
        <div className="row between"><span /><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy}>{course ? 'Guardar' : 'Crear curso'}</button></div></div>
      </form>
    </Modal>
  )
}
