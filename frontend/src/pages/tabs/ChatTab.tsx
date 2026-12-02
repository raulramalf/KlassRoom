import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CornerUpLeft, MessageSquare, Pencil, Send, SmilePlus, Trash2, X } from 'lucide-react'
import { api, REACTIONS, type ChatMessage } from '../../lib/api'
import { useCourseChat } from '../../lib/chat'
import { useAuth } from '../../lib/auth'
import { fmtTime } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { Avatar, ErrorText } from '../../components/ui'

const GROUP_MS = 5 * 60 * 1000

/** Resalta las @menciones (solo visual: no genera avisos). */
function withMentions(text: string) {
  return text.split(/(@[\p{L}\d_.-]+)/u).map((part, i) => part.startsWith('@') ? <span key={i} className="mention">{part}</span> : part)
}

export default function ChatTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const { user } = useAuth()
  const toast = useToast()
  const { messages, connected, error, send, notifyTyping, typingNames, online } = useCourseChat(courseId)
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null)
  const [picker, setPicker] = useState<number | null>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [messages.length])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (send(text, replyTo?.id)) { setText(''); setReplyTo(null) }
  }
  const act = (fn: () => Promise<unknown>) => fn().catch(e => toast(e instanceof Error ? e.message : 'Error', 'error'))
  const others = typingNames.filter(n => n !== user?.name)

  return (
    <div className="card chat">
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
            <div key={m.id} className={`m-row${grouped ? ' grouped' : ''}`}>
              <div className="m-av">{!grouped && <Avatar name={m.senderName} size="lg" />}</div>
              <div style={{ minWidth: 0 }}>
                {!grouped && <div className="m-head"><strong>{m.senderName}</strong><small>{fmtTime(m.createdAt)}</small></div>}
                {m.replyTo && <div className="m-quote"><strong style={{ fontWeight: 700 }}>{m.replyTo.senderName}</strong> {m.replyTo.preview}</div>}
                {m.deleted ? <div className="m-deleted">Mensaje eliminado</div>
                  : editing?.id === m.id ? (
                    <form className="row nowrap" onSubmit={e => { e.preventDefault(); void act(() => api.editMessage(m.id, editing.text)).then(() => setEditing(null)) }}>
                      <input value={editing.text} onChange={e => setEditing({ id: m.id, text: e.target.value })} maxLength={2000} autoFocus aria-label="Editar mensaje" />
                      <button className="primary small" disabled={!editing.text.trim()}>Guardar</button>
                      <button type="button" className="small" onClick={() => setEditing(null)}>Cancelar</button>
                    </form>
                  ) : <div className="m-text">{withMentions(m.content)}{m.editedAt && <span className="m-edited">(editado)</span>}</div>}
                {!m.deleted && m.reactions.length > 0 && (
                  <div className="reacts">
                    {m.reactions.map(r => {
                      const iReacted = !!user && r.userIds.includes(user.id)
                      return <button key={r.emoji} className={`react${iReacted ? ' mine' : ''}`} aria-pressed={iReacted} aria-label={`${r.emoji} ${r.userIds.length}`}
                        onClick={() => act(() => api.reactMessage(m.id, r.emoji))}>{r.emoji} {r.userIds.length}</button>
                    })}
                  </div>
                )}
              </div>

              {!m.deleted && editing?.id !== m.id && (
                <div className="m-actions">
                  <button aria-label="Reaccionar" title="Reaccionar" onClick={() => setPicker(p => (p === m.id ? null : m.id))}><SmilePlus size={15} /></button>
                  <button aria-label="Responder" title="Responder" onClick={() => setReplyTo(m)}><CornerUpLeft size={15} /></button>
                  {mine && <button aria-label="Editar" title="Editar" onClick={() => setEditing({ id: m.id, text: m.content })}><Pencil size={14} /></button>}
                  {(mine || teacher) && <button aria-label="Eliminar" title="Eliminar" onClick={() => window.confirm('¿Eliminar este mensaje?') && act(() => api.deleteMessage(m.id))}><Trash2 size={14} /></button>}
                  {picker === m.id && (
                    <div className="picker-pop" role="menu">
                      {REACTIONS.map(e => <button key={e} role="menuitem" onClick={() => { setPicker(null); void act(() => api.reactMessage(m.id, e)) }}>{e}</button>)}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
        <div ref={end} />
      </div>

      <div className="typing" aria-live="polite">
        {others.length === 1 ? `${others[0]} está escribiendo…` : others.length > 1 ? `${others.join(', ')} están escribiendo…` : ''}
      </div>
      {replyTo && (
        <div className="reply-bar">
          <CornerUpLeft size={14} /><span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Respondiendo a <strong>{replyTo.senderName}</strong>: {replyTo.content}</span>
          <button className="ghost icon small" onClick={() => setReplyTo(null)} aria-label="Cancelar respuesta"><X size={14} /></button>
        </div>
      )}
      <form className="composer" onSubmit={submit} style={{ marginTop: 6 }}>
        <input value={text} onChange={e => { setText(e.target.value); notifyTyping() }} maxLength={2000}
          placeholder={connected ? 'Escribe un mensaje al curso. Usa @nombre para mencionar' : 'Conectando…'} aria-label="Mensaje" />
        <button className="primary icon" disabled={!connected || !text.trim()} aria-label="Enviar"><Send size={15} /></button>
      </form>
      {error && <div style={{ padding: '0 14px 12px' }}><ErrorText error={error} /></div>}
    </div>
  )
}
