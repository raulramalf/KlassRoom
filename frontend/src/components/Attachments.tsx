import { useRef, useState } from 'react'
import { Paperclip, X } from 'lucide-react'
import { api, downloadFile, type Attachment } from '../lib/api'
import { useBlobUrl } from '../lib/blob'
import { useToast } from '../lib/toast'
import { ACCEPT, FileIcon, MAX_BYTES, fileKind, fmtSize } from './files'
import Lightbox from './Lightbox'
import { ErrorText } from './ui'

export { ACCEPT }

function Thumb({ a, onOpen }: { a: Attachment; onOpen: () => void }) {
  const { url, failed, ref } = useBlobUrl(`/api/files/${a.id}`, true)
  return (
    <button ref={ref} className="att-thumb" onClick={onOpen} aria-label={`Ver imagen ${a.name}`} title={a.name}>
      {url ? <img src={url} alt="" loading="lazy" /> : <span className="ph" aria-hidden="true">{failed ? '!' : ''}</span>}
    </button>
  )
}

/** Archivos ya adjuntos: las imágenes se ven como miniaturas (y se amplían); el resto se descarga con el token de sesión. */
export function AttachmentList({ items }: { items: Attachment[] }) {
  const toast = useToast()
  const [open, setOpen] = useState<number | null>(null)
  if (!items || items.length === 0) return null
  const images = items.filter(a => fileKind(a.contentType, a.name) === 'image')
  const others = items.filter(a => fileKind(a.contentType, a.name) !== 'image')
  const dl = (a: { id: number; name: string }) => downloadFile(a.id, a.name).catch(e => toast(e.message, 'error'))
  return (
    <div className="stack" style={{ gap: 8 }}>
      {images.length > 0 && <div className="att-thumbs">{images.map((a, i) => <Thumb key={a.id} a={a} onOpen={() => setOpen(i)} />)}</div>}
      {others.length > 0 && (
        <div className="files">
          {others.map(a => (
            <button key={a.id} className="file-chip" title={`Descargar ${a.name}`} onClick={() => dl(a)}>
              <FileIcon kind={fileKind(a.contentType, a.name)} size={14} /><span className="nm">{a.name}</span><small>{fmtSize(a.size)}</small>
            </button>
          ))}
        </div>
      )}
      {open !== null && <Lightbox items={images} index={open} onIndex={setOpen} onClose={() => setOpen(null)} onDownload={dl} />}
    </div>
  )
}

/** Selector de archivos: sube cada uno al curso y devuelve la lista de adjuntos elegidos. */
export function FilePicker({ courseId, value, onChange, max = 10 }: {
  courseId: number; value: Attachment[]; onChange: (v: Attachment[]) => void; max?: number
}) {
  const input = useRef<HTMLInputElement>(null)
  const pending = useRef<Set<number>>(new Set()) // subidos desde este selector (se pueden borrar del servidor)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pick = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError(null)
    if (value.length + files.length > max) { setError(`Máximo ${max} archivos`); return }
    const added: Attachment[] = []
    setBusy(true)
    try {
      for (const f of Array.from(files)) {
        if (f.size > MAX_BYTES) throw new Error(`«${f.name}» supera los 10 MB`)
        const a = await api.upload(courseId, f)
        pending.current.add(a.id)
        added.push(a)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo subir el archivo')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
      if (added.length) onChange([...value, ...added])
    }
  }

  const remove = (a: Attachment) => {
    if (pending.current.has(a.id)) { pending.current.delete(a.id); api.deleteFile(a.id).catch(() => {}) }
    onChange(value.filter(v => v.id !== a.id))
  }

  return (
    <div className="picker">
      <div className="files">
        {value.map(a => (
          <span key={a.id} className="file-chip">
            <FileIcon kind={fileKind(a.contentType, a.name)} size={14} /><span className="nm">{a.name}</span><small>{fmtSize(a.size)}</small>
            <button type="button" className="ghost icon small" onClick={() => remove(a)} aria-label={`Quitar ${a.name}`}><X size={13} /></button>
          </span>
        ))}
        <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={e => pick(e.target.files)} />
        <button type="button" className="small" onClick={() => input.current?.click()} disabled={busy || value.length >= max}>
          <Paperclip size={14} />{busy ? 'Subiendo…' : 'Adjuntar archivos'}
        </button>
      </div>
      <ErrorText error={error} />
    </div>
  )
}
