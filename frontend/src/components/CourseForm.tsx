import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { api, type Course } from '../lib/api'
import { useBlobUrl } from '../lib/blob'
import { COURSE_COLORS } from '../lib/format'
import { useToast } from '../lib/toast'
import { ErrorText, Modal, useAction } from './ui'

const IMG_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp']
const IMG_MAX = 5 * 1024 * 1024

/** Crear o editar un curso (profesor). */
export default function CourseForm({ course, onClose, onSaved }: { course?: Course; onClose: () => void; onSaved: (c: Course) => void }) {
  const [title, setTitle] = useState(course?.title ?? '')
  const [section, setSection] = useState(course?.section ?? '')
  const [description, setDescription] = useState(course?.description ?? '')
  const [color, setColor] = useState(course?.color ?? COURSE_COLORS[0]!)
  const [studentUploads, setStudentUploads] = useState(course?.studentUploads ?? true)
  const { busy, error, run } = useAction()
  const toast = useToast()

  // Portada: la imagen ya guardada, la nueva elegida (con vista previa) o ninguna
  const [cover, setCover] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [dropCover, setDropCover] = useState(false)
  const [coverError, setCoverError] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const saved = useBlobUrl(course?.coverVersion ? `/api/courses/${course.id}/cover?v=${course.coverVersion}` : null)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  const shownCover = preview ?? (dropCover ? null : saved.url)

  const choose = (f: File | undefined) => {
    if (!f) return
    const ext = f.name.includes('.') ? f.name.slice(f.name.lastIndexOf('.') + 1).toLowerCase() : ''
    if (!IMG_EXT.includes(ext)) { setCoverError('Usa una imagen PNG, JPG, GIF o WebP'); return }
    if (f.size > IMG_MAX) { setCoverError('La imagen supera los 5 MB'); return }
    setCoverError(null); setCover(f); setDropCover(false); setPreview(URL.createObjectURL(f))
  }
  const clearCover = () => { setCover(null); setPreview(null); setDropCover(true); setCoverError(null) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const body = { title, description, color, section, studentUploads }
    const result = await run(async () => {
      let c = await (course ? api.updateCourse(course.id, body) : api.createCourse(body))
      try {
        if (cover) { await api.uploadCover(c.id, cover); c = await api.course(c.id) }
        else if (dropCover && course?.coverVersion) { await api.removeCover(c.id); c = await api.course(c.id) }
      } catch (err) {
        // El curso ya está guardado; solo falló la imagen.
        toast(`El curso se guardó, pero la imagen no: ${err instanceof Error ? err.message : 'error desconocido'}`, 'error')
      }
      return c
    })
    if (result) { toast(course ? 'Curso actualizado' : 'Curso creado'); onSaved(result) }
  }

  return (
    <Modal title={course ? 'Ajustes del curso' : 'Crear curso'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label>Nombre del curso<input value={title} onChange={e => setTitle(e.target.value)} required maxLength={150} autoFocus placeholder="Matemáticas 3º ESO" /></label>
        <label>Grupo / aula<input value={section} onChange={e => setSection(e.target.value)} maxLength={80} placeholder="3ºA · Aula 12" /></label>
        <label>Descripción<textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} /></label>
        <div className="stack" style={{ gap: 6 }}>
          <span className="muted" style={{ fontSize: 12 }}>Imagen de portada <span className="faint">(opcional · PNG, JPG, GIF o WebP, hasta 5 MB)</span></span>
          <div className={`cover-edit${shownCover ? ' has' : ''}`} style={{ ['--course' as string]: color, ...(shownCover ? { backgroundImage: `url(${shownCover})` } : {}) }}
            onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); choose(e.dataTransfer.files[0]) }}>
            {!shownCover && <span className="faint"><ImagePlus size={20} aria-hidden="true" /> Arrastra una imagen o elige un archivo</span>}
          </div>
          <input ref={picker} type="file" accept=".png,.jpg,.jpeg,.gif,.webp" hidden onChange={e => { choose(e.target.files?.[0]); e.target.value = '' }} />
          <div className="row">
            <button type="button" className="small" onClick={() => picker.current?.click()}><ImagePlus size={14} aria-hidden="true" />{shownCover ? 'Cambiar imagen' : 'Elegir imagen'}</button>
            {shownCover && <button type="button" className="small danger" onClick={clearCover}><Trash2 size={14} aria-hidden="true" />Quitar</button>}
          </div>
          <ErrorText error={coverError} />
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <span className="muted" style={{ fontSize: 12 }}>Color</span>
          <div className="swatches">
            {COURSE_COLORS.map(c => (
              <button key={c} type="button" className={`swatch${c === color ? ' on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Color ${c}`} aria-pressed={c === color} />
            ))}
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={studentUploads} onChange={e => setStudentUploads(e.target.checked)} />
          <span>Permitir que los alumnos propongan archivos a la biblioteca<br /><span className="faint" style={{ fontWeight: 400 }}>Tú los apruebas antes de que los vea el resto del curso.</span></span>
        </label>
        <ErrorText error={error} />
        <div className="row between"><span /><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy}>{course ? 'Guardar' : 'Crear curso'}</button></div></div>
      </form>
    </Modal>
  )
}
