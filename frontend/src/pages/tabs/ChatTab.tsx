import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MessageSquare, Send } from 'lucide-react'
import { useCourseChat } from '../../lib/chat'
import { fmtTime } from '../../lib/format'
import { Avatar, ErrorText } from '../../components/ui'

const GROUP_MS = 5 * 60 * 1000

export default function ChatTab({ courseId }: { courseId: number }) {
  const { messages, connected, error, send } = useCourseChat(courseId)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [messages.length])

  const submit = (e: FormEvent) => { e.preventDefault(); if (send(text)) setText('') }

  return (
    <div className="card chat">
      <div className="chat-head">
        <MessageSquare size={16} />Chat del curso
        <span className="row" style={{ marginLeft: 'auto', fontWeight: 400, fontSize: 12, gap: 6 }}>
          <span className={`dot${connected ? ' on' : ''}`} />{connected ? 'Conectado' : 'Conectando…'}
        </span>
      </div>
      <div className="chat-log" role="log" aria-live="polite">
        {messages.length === 0 && <p className="muted" style={{ padding: 16 }}>Aún no hay mensajes. Escribe el primero.</p>}
        {messages.map((m, i) => {
          const prev = messages[i - 1]
          const grouped = !!prev && prev.senderId === m.senderId && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < GROUP_MS
          return (
            <div key={m.id} className={`m-row${grouped ? ' grouped' : ''}`}>
              <div className="m-av">{!grouped && <Avatar name={m.senderName} size="lg" />}</div>
              <div>
                {!grouped && <div className="m-head"><strong>{m.senderName}</strong><small>{fmtTime(m.createdAt)}</small></div>}
                <div className="m-text">{m.content}</div>
              </div>
            </div>
          )
        })}
        <div ref={end} />
      </div>
      <form className="composer" onSubmit={submit}>
        <input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder={connected ? 'Escribe un mensaje al curso' : 'Conectando…'} aria-label="Mensaje" />
        <button className="primary icon" disabled={!connected || !text.trim()} aria-label="Enviar"><Send size={15} /></button>
      </form>
      {error && <div style={{ padding: '0 14px 12px' }}><ErrorText error={error} /></div>}
    </div>
  )
}
