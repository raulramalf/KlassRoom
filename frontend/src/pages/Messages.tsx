import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Client } from '@stomp/stompjs'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MessageSquare, Send } from 'lucide-react'
import { api, tokenStore, type Conversation, type Dm } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtTime, timeAgo } from '../lib/format'
import { wsUrl } from '../lib/chat'
import { usePageTitle } from '../lib/title'
import { PageHeader } from '../components/PageHeader'
import { Avatar, Empty, ErrorText, Spinner, useAction } from '../components/ui'

/** Mensajes privados profesor ↔ alumno (solo entre personas que comparten un curso). */
export default function Messages() {
  usePageTitle('Mensajes')
  const { user } = useAuth()
  const { userId } = useParams()
  const otherId = userId ? Number(userId) : null
  const nav = useNavigate()
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [thread, setThread] = useState<Dm[]>([])
  const [text, setText] = useState('')
  const { busy, error, run } = useAction()
  const end = useRef<HTMLDivElement>(null)

  const loadConvs = useCallback(() => { api.dmConversations().then(setConvs).catch(() => setConvs([])) }, [])
  const loadThread = useCallback(() => {
    if (otherId) api.dmThread(otherId).then(t => { setThread(t); loadConvs() }).catch(() => setThread([]))
    else setThread([])
  }, [otherId, loadConvs])

  useEffect(loadConvs, [loadConvs])
  useEffect(loadThread, [loadThread])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [thread.length])

  // Mensajes nuevos en vivo por el buzón privado /topic/users/{yo}/dm
  useEffect(() => {
    if (!user) return
    const c = new Client({
      brokerURL: wsUrl(),
      connectHeaders: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
      reconnectDelay: 3000,
      onConnect: () => c.subscribe(`/topic/users/${user.id}/dm`, () => { loadConvs(); loadThread() }),
    })
    c.activate()
    return () => { void c.deactivate() }
  }, [user, loadConvs, loadThread])

  const active = convs?.find(c => c.user.id === otherId)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!otherId || !text.trim()) return
    if (await run(() => api.dmSend(otherId, text))) { setText(''); loadThread() }
  }

  if (convs === null) return <Spinner />
  return (
    <>
      <PageHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Mensajes' }]} eyebrow="Comunicación" title="Mensajes" description={`Conversaciones privadas con ${user?.role === 'TEACHER' ? 'tus alumnos' : 'tus profesores'}.`} />
      {convs.length === 0 ? (
        <Empty icon={<MessageSquare size={22} />}>{user?.role === 'TEACHER' ? 'Cuando tengas alumnos en tus cursos podrás escribirles aquí.' : 'Únete a un curso para poder escribir a tu profesor.'}</Empty>
      ) : (
        <div className={`dm${otherId ? ' has-thread' : ''}`}>
          <nav className="dm-list" aria-label="Conversaciones">
            {convs.map(c => (
              <button key={c.user.id} className={`dm-item${c.user.id === otherId ? ' active' : ''}`} onClick={() => nav(`/messages/${c.user.id}`)}>
                <Avatar name={c.user.name} userId={c.user.id} size="lg" />
                <span className="meta"><strong>{c.user.name}</strong><small>{c.lastMessage ?? (c.user.role === 'TEACHER' ? 'Profesor' : 'Alumno')}</small></span>
                <span className="faint" style={{ fontSize: 11, textAlign: 'right' }}>{c.lastAt ? timeAgo(c.lastAt) : ''}{c.unread > 0 && <span className="unread-pill" style={{ marginTop: 4, marginLeft: 'auto' }}>{c.unread}</span>}</span>
              </button>
            ))}
          </nav>
          <section className="dm-thread">
            {!otherId || !active ? <div className="center muted" style={{ gridRow: '1 / -1' }}>Elige una conversación</div> : (
              <>
                <div className="dm-head">
                  <button className="ghost icon small menu-btn" onClick={() => nav('/messages')} aria-label="Volver"><ArrowLeft size={16} /></button>
                  <Avatar name={active.user.name} userId={active.user.id} /><span>{active.user.name}</span>
                  <span className="badge" style={{ marginLeft: 'auto' }}>{active.user.role === 'TEACHER' ? 'Profesor' : 'Alumno'}</span>
                </div>
                <div className="dm-log" role="log" aria-live="polite">
                  {thread.length === 0 && <p className="muted">Aún no habéis hablado. Escribe el primer mensaje.</p>}
                  {thread.map(m => (
                    <div key={m.id} className={`bubble-dm${m.senderId === user?.id ? ' mine' : ''}`}>{m.content}<small>{fmtTime(m.createdAt)}</small></div>
                  ))}
                  <div ref={end} />
                </div>
                <div>
                  <form className="composer" onSubmit={submit} style={{ marginTop: 8 }}>
                    <input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder={`Escribe a ${active.user.name.split(' ')[0]}`} aria-label="Mensaje privado" />
                    <button className="primary icon" disabled={busy || !text.trim()} aria-label="Enviar"><Send size={15} /></button>
                  </form>
                  <div style={{ padding: '0 var(--sp-md) var(--sp-sm)' }}><ErrorText error={error} /></div>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </>
  )
}
