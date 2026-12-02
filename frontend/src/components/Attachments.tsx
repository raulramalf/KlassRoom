import { useRef, useState } from 'react'
import { File, FileText, Image as ImageIcon, Paperclip, X } from 'lucide-react'
import { api, downloadFile, type Attachment } from '../lib/api'
import { useToast } from '../lib/toast'
import { ErrorText } from './ui'

const MAX_BYTES = 10 * 1024 * 1024
export const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp,.zip'

const fmtSize = (n: number) => n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`
const iconFor = (t: string) => t.startsWith('image/') ? <ImageIcon size={15} /> : t === 'application/pdf' || t.startsWith('text/') ? <FileText size={15} /> : <File size={15} />

/** Archivos ya adjuntos: al pulsar se descargan (con el token de sesión). */
export function AttachmentList({ items }: { items: Attachment[] }) {
  const toast = useToast()
  if (!items || items.length === 0) return null
  return (
    <div className="files">
      {items.map(a => (
        <button key={a.id} className="file-chip" title={`Descargar ${a.name}`}
          onClick={() => downloadFile(a.id, a.name).catch(e => toast(e.message, 'error'))}>
          {iconFor(a.contentType)}<span className="nm">{a.name}</span><small>{fmtSize(a.size)}</small>
        </button>
      ))}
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
            {iconFor(a.contentType)}<span className="nm">{a.name}</span><small>{fmtSize(a.size)}</small>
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
