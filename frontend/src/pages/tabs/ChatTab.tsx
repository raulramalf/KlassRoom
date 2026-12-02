import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useCourseChat } from '../../lib/chat'
import { useAuth } from '../../lib/auth'
import { fmtTime } from '../../lib/format'
import { ErrorText } from '../../components/ui'

export default function ChatTab({ courseId }: { courseId: number }) {
  const { user } = useAuth()
  const { messages, connected, error, send } = useCourseChat(courseId)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [messages.length])

  const submit = (e: FormEvent) => { e.preventDefault(); if (send(text)) setText('') }

  return (
    <div className="card chat">
      <div className="chat-log" role="log" aria-live="polite">
        {messages.length === 0 && <p className="muted">Aún no hay mensajes. Rompe el hielo 👋</p>}
        {messages.map(m => (
          <div key={m.id} className={`msg${m.senderId === user?.id ? ' mine' : ''}`}>
            <div className="who">{m.senderName} · {fmtTime(m.createdAt)}</div>
            <div className="msg-body">{m.content}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={submit}>
        <input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder={connected ? 'Escribe un mensaje…' : 'Conectando…'} aria-label="Mensaje" />
        <button className="primary" disabled={!connected || !text.trim()}>Enviar</button>
        <span className={`dot${connected ? ' on' : ''}`} title={connected ? 'Conectado' : 'Desconectado'} />
      </form>
      <ErrorText error={error} />
    </div>
  )
}
