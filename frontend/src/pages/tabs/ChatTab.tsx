import { useEffect, useRef, useState } from 'react'
import { CornerUpLeft, MessageSquare, Paperclip, Pencil, SmilePlus, Trash2, X } from 'lucide-react'
import { api, REACTIONS, type Attachment, type ChatMessage } from '../../lib/api'
import { useBlobUrl } from '../../lib/blob'
import { useCourseChat } from '../../lib/chat'
import { useAuth } from '../../lib/auth'
import { fmtTime } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { useConfirm } from '../../lib/confirm'
import { AttachmentList } from '../../components/Attachments'
import Composer from '../../components/Composer'
import { ACCEPT, FileIcon, fileKind, rejectReason } from '../../components/files'
import MessageRow from '../../components/MessageRow'
import { ErrorText } from '../../components/ui'

const GROUP_MS = 5 * 60 * 1000
const MAX_ATTACHMENTS = 4

/** Archivo ya subido y listo para enviar con el mensaje; se puede quitar. */
function PendingItem({ a, onRemove }: { a: Attachment; onRemove: () => void }) {
  const kind = fileKind(a.contentType, a.name)
  const { url } = useBlobUrl(kind === 'image' ? `/api/files/${a.id}` : null)
  return (
    <li className="pending-att">
      {kind === 'image' ? (url ? <img src={url} alt="" /> : <span className="ph" aria-hidden="true" />) : <FileIcon kind={kind} size={16} />}
      <span className="nm" title={a.name}>{a.name}</span>
      <button type="button" className="ghost icon small" onClick={onRemove} aria-label={`Quitar ${a.name}`}><X size={13} aria-hidden="true" /></button>
    </li>
  )
}

/** Resalta las @menciones (solo visual: no genera avisos). */
function withMentions(text: string) {
  return text.split(/(@[\p{L}\d_.-]+)/u).map((part, i) => part.startsWith('@') ? <span key={i} className="mention">{part}</span> : part)
}

export default function ChatTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const { user } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const { messages, connected, error, send, notifyTyping, typingNames, online } = useCourseChat(courseId)
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null)
  const [picker, setPicker] = useState<number | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Attachment[]>([])
  const [uploading, setUploading] = useState(0)
  const [dragging, setDragging] = useState(false)
  const depth = useRef(0)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [messages.length])

  const act = (fn: () => Promise<unknown>) => fn().catch(e => toast(e instanceof Error ? e.message : 'Error', 'error'))
  const others = typingNames.filter(n => n !== user?.name)

  // Adjuntar: el archivo se sube al curso (queda pendiente) y se envía con el mensaje. Las imágenes del portapapeles se nombran solas.
  const attach = async (list: File[]) => {
    let have = pending.length + uploading   // contador local: el estado de React no se actualiza dentro del bucle
    for (const f of list) {
      if (have >= MAX_ATTACHMENTS) { toast(`Máximo ${MAX_ATTACHMENTS} archivos por mensaje`, 'error'); break }
      const bad = rejectReason(f)
      if (bad) { toast(`«${f.name}» ${bad}`, 'error'); continue }
      have++
      setUploading(n => n + 1)
      try { const a = await api.upload(courseId, f); setPending(p => [...p, a]) } catch (e) { have--; toast(e instanceof Error ? e.message : 'No se pudo subir', 'error') } finally { setUploading(n => n - 1) }
    }
  }
  const removePending = (a: Attachment) => { setPending(p => p.filter(x => x.id !== a.id)); api.deleteFile(a.id).catch(() => {}) }
  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const imgs = Array.from(e.clipboardData.files).filter(f => f.type.startsWith('image/'))
    if (imgs.length === 0) return
    e.preventDefault()
    const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')
    void attach(imgs.map((f, i) => new File([f], `captura-${stamp}${imgs.length > 1 ? `-${i + 1}` : ''}.${f.type.split('/')[1] === 'jpeg' ? 'jpg' : f.type.split('/')[1]}`, { type: f.type })))
  }
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files')

  return (
    <div className={`card chat${dragging ? ' dragging' : ''}`}
      onDragEnter={e => { if (hasFiles(e)) { e.preventDefault(); depth.current++; setDragging(true) } }}
      onDragOver={e => { if (hasFiles(e)) e.preventDefault() }}
      onDragLeave={() => { depth.current = Math.max(0, depth.current - 1); if (depth.current === 0) setDragging(false) }}
      onDrop={e => { e.preventDefault(); depth.current = 0; setDragging(false); void attach(Array.from(e.dataTransfer.files)) }}>
      <div className="chat-head">
        <MessageSquare size={16} />Chat del curso
        <span className="row" style={{ marginLeft: 'auto', fontWeight: 400, fontSize: 12, gap: 10 }}>
          <span title="Miembros conectados ahora">{online.size} en línea</span>
          <span className="row" style={{ gap: 6 }}><span className={`dot${connected ? ' on' : ''}`} />{connected ? 'Conectado' : 'Conectando…'}</span>
        </span>
      </div>

      <div className="chat-log" role="log" aria-live="polite">
        {messages.length === 0 && <p className="muted" style={{ padding: 16 }}>Aún no hay mensajes. Escribe el primero.</p>}
        {messages.map((m, i) => {
          const prev = messages[i - 1]
          const grouped = !!prev && !prev.deleted && prev.senderId === m.senderId && !m.replyTo && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < GROUP_MS
          const mine = m.senderId === user?.id
          return (
            <MessageRow key={m.id} author={m.senderName} authorId={m.senderId} time={fmtTime(m.createdAt)} grouped={grouped} online={online.has(m.senderId)} deleted={m.deleted}
              quote={m.replyTo ? { author: m.replyTo.senderName, preview: m.replyTo.preview } : null}
              reactions={m.reactions.length > 0 ? (
                <div className="reacts">
                  {m.reactions.map(r => {
                    const iReacted = !!user && r.userIds.includes(user.id)
                    return <button key={r.emoji} className={`react${iReacted ? ' mine' : ''}`} aria-pressed={iReacted} aria-label={`${r.emoji} ${r.userIds.length}`}
                      onClick={() => act(() => api.reactMessage(m.id, r.emoji))}>{r.emoji} {r.userIds.length}</button>
                  })}
                </div>
              ) : undefined}
              actions={editing?.id !== m.id ? (<>
                <button aria-label="Reaccionar" title="Reaccionar" onClick={() => setPicker(p => (p === m.id ? null : m.id))}><SmilePlus size={15} aria-hidden="true" /></button>
                <button aria-label="Responder" title="Responder" onClick={() => setReplyTo(m)}><CornerUpLeft size={15} aria-hidden="true" /></button>
                {mine && <button aria-label="Editar" title="Editar" onClick={() => setEditing({ id: m.id, text: m.content })}><Pencil size={14} aria-hidden="true" /></button>}
                {(mine || teacher) && <button aria-label="Eliminar" title="Eliminar" onClick={async () => { if (await confirm({ title: 'Eliminar mensaje', danger: true, confirmLabel: 'Eliminar', message: '¿Eliminar este mensaje?' })) await act(() => api.deleteMessage(m.id)) }}><Trash2 size={14} aria-hidden="true" /></button>}
                {picker === m.id && (
                  <div className="picker-pop" role="menu">
                    {REACTIONS.map(e => <button key={e} role="menuitem" onClick={() => { setPicker(null); void act(() => api.reactMessage(m.id, e)) }}>{e}</button>)}
                  </div>
                )}
              </>) : undefined}>
              {editing?.id === m.id ? (
                <form className="row nowrap" onSubmit={e => { e.preventDefault(); void act(() => api.editMessage(m.id, editing.text)).then(() => setEditing(null)) }}>
                  <input value={editing.text} onChange={e => setEditing({ id: m.id, text: e.target.value })} maxLength={2000} autoFocus aria-label="Editar mensaje" />
                  <button className="primary small" disabled={!editing.text.trim()}>Guardar</button>
                  <button type="button" className="small" onClick={() => setEditing(null)}>Cancelar</button>
                </form>
              ) : <>
                {m.content && <div className="m-text">{withMentions(m.content)}{m.editedAt && <span className="m-edited">(editado)</span>}</div>}
                {m.attachments?.length > 0 && <div className="m-atts"><AttachmentList items={m.attachments} /></div>}
              </>}
            </MessageRow>
          )
        })}
        <div ref={end} />
      </div>

      <div className="typing" aria-live="polite">
        {others.length === 1 ? `${others[0]} está escribiendo…` : others.length > 1 ? `${others.join(', ')} están escribiendo…` : ''}
      </div>
      <Composer value={text} onChange={v => { setText(v); notifyTyping() }}
        onSubmit={() => { if (send(text, replyTo?.id, pending.map(a => a.id))) { setText(''); setReplyTo(null); setPending([]) } }}
        placeholder={connected ? 'Escribe un mensaje, pega o arrastra una imagen. @nombre para mencionar' : 'Conectando…'} label="Mensaje"
        disabled={!connected || uploading > 0} canSend={text.trim().length > 0 || pending.length > 0} onPaste={onPaste}
        extra={<>
          <input ref={fileInput} type="file" multiple accept={ACCEPT} hidden onChange={e => { void attach(Array.from(e.target.files ?? [])); e.target.value = '' }} />
          <button type="button" className="ghost icon" onClick={() => fileInput.current?.click()} aria-label="Adjuntar archivos" title="Adjuntar archivos o imágenes" disabled={!connected}><Paperclip size={16} aria-hidden="true" /></button>
        </>}
        above={<>
          {replyTo && (
            <div className="reply-bar">
              <CornerUpLeft size={14} aria-hidden="true" /><span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Respondiendo a <strong>{replyTo.senderName}</strong>: {replyTo.content || 'archivo adjunto'}</span>
              <button className="ghost icon small" onClick={() => setReplyTo(null)} aria-label="Cancelar respuesta"><X size={14} aria-hidden="true" /></button>
            </div>
          )}
          {(pending.length > 0 || uploading > 0) && (
            <ul className="pending-atts" aria-label="Archivos por enviar">
              {pending.map(a => <PendingItem key={a.id} a={a} onRemove={() => removePending(a)} />)}
              {uploading > 0 && <li className="pending-att muted" role="status">Subiendo…</li>}
            </ul>
          )}
        </>} />
      {dragging && <div className="drop-veil" aria-hidden="true"><Paperclip size={32} /><strong>Suelta para adjuntar al mensaje</strong></div>}
      {error && <div style={{ padding: '0 14px 12px' }}><ErrorText error={error} /></div>}
    </div>
  )
}
