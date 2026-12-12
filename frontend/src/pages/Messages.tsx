import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Client } from '@stomp/stompjs'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCheck, MessageSquare, PanelRight, Search, Send, Users, X } from 'lucide-react'
import { api, tokenStore, type Conversation, type Course, type Dm } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate, fmtTime, localKey, timeAgo } from '../lib/format'
import { wsUrl } from '../lib/chat'
import { usePageTitle } from '../lib/title'
import { FilterPills } from '../components/kit'
import { PageHeader } from '../components/PageHeader'
import { Avatar, Empty, ErrorText, Spinner, useAction } from '../components/ui'

const dayLabel = (iso: string) => {
  const k = localKey(new Date(iso)), today = new Date()
  if (k === localKey(today)) return 'Hoy'
  if (k === localKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))) return 'Ayer'
  return fmtDate(iso)
}

/** Resalta las coincidencias de la búsqueda sin interpretar HTML (se parte el texto, no se inyecta). */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'))
  return <>{parts.map((p, i) => p.toLowerCase() === query.toLowerCase() ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>)}</>
}

/** Mensajes: lista de conversaciones y chats de clase, conversación activa y panel de contexto de la persona. */
export default function Messages() {
  usePageTitle('Mensajes')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const { userId } = useParams()
  const otherId = userId ? Number(userId) : null
  const nav = useNavigate()
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [thread, setThread] = useState<Dm[]>([])
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [q, setQ] = useState('')
  const [find, setFind] = useState<string | null>(null)
  const [info, setInfo] = useState(true)
  const [shared, setShared] = useState<Course[] | null>(null)
  const { busy, error, run } = useAction()
  const end = useRef<HTMLDivElement>(null)

  const loadConvs = useCallback(() => { api.dmConversations().then(setConvs).catch(() => setConvs([])) }, [])
  const loadThread = useCallback(() => {
    if (otherId) api.dmThread(otherId).then(t => { setThread(t); loadConvs() }).catch(() => setThread([]))
    else setThread([])
  }, [otherId, loadConvs])

  useEffect(loadConvs, [loadConvs])
  useEffect(() => { api.courses().then(setCourses).catch(() => {}) }, [])
  useEffect(loadThread, [loadThread])
  useEffect(() => { setFind(null); setShared(null) }, [otherId])
  useEffect(() => { if (find === null) end.current?.scrollIntoView({ block: 'end' }) }, [thread.length, find])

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

  // Confirmación de lectura: el remitente se entera de que su mensaje se ha leído sin recargar (se revisa cada 20 s mientras la pestaña es visible).
  useEffect(() => {
    if (!otherId) return
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') loadThread() }, 20000)
    return () => window.clearInterval(t)
  }, [otherId, loadThread])

  const active = convs?.find(c => c.user.id === otherId)

  // Clases en común con la persona de la conversación (para el panel de contexto).
  useEffect(() => {
    if (!otherId || !active) return
    let cancelled = false
    Promise.all(courses.slice(0, 12).map(c => api.people(c.id).then(p => (p.teacher.id === otherId || p.students.some(s => s.id === otherId) ? c : null)).catch(() => null)))
      .then(list => { if (!cancelled) setShared(list.filter((c): c is Course => c !== null)) })
    return () => { cancelled = true }
  }, [otherId, active, courses])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!otherId || !text.trim()) return
    if (await run(() => api.dmSend(otherId, text))) { setText(''); loadThread() }
  }

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (convs ?? []).filter(c => (filter === 'all' || c.unread > 0) && (!needle || c.user.name.toLowerCase().includes(needle) || (c.lastMessage ?? '').toLowerCase().includes(needle)))
  }, [convs, q, filter])
  const unreadTotal = (convs ?? []).reduce((n, c) => n + c.unread, 0)
  const shown = useMemo(() => find ? thread.filter(m => m.content.toLowerCase().includes(find.toLowerCase())) : thread, [thread, find])
  const lastSeenId = useMemo(() => { for (let i = thread.length - 1; i >= 0; i--) if (thread[i]!.senderId === user?.id && thread[i]!.readAt) return thread[i]!.id; return null }, [thread, user])

  if (convs === null) return <Spinner />
  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Mensajes' }]} eyebrow="Comunicación" title="Mensajes" description={`Conversaciones privadas con ${teacher ? 'tus alumnos' : 'tus profesores'} y los chats de tus clases.`} />
      {convs.length === 0 && courses.length === 0 ? (
        <Empty icon={<MessageSquare size={22} />}>{teacher ? 'Cuando tengas alumnos en tus clases podrás escribirles aquí.' : 'Únete a una clase para poder escribir a tu profesor.'}</Empty>
      ) : (
        <div className={`dm3${otherId ? ' has-thread' : ''}${info && active ? ' with-info' : ''}`}>
          <nav className="dm-list" aria-label="Conversaciones">
            <div className="dm-tools">
              <label className="search-field"><Search size={15} aria-hidden="true" /><span className="sr-only">Buscar conversaciones</span>
                <input type="search" placeholder="Buscar personas o mensajes" value={q} onChange={e => setQ(e.target.value)} /></label>
              <FilterPills label="Filtrar conversaciones" value={filter} onChange={setFilter} options={[{ key: 'all', label: 'Todos' }, { key: 'unread', label: 'Sin leer', count: unreadTotal || undefined }]} />
            </div>
            <h2 className="dm-group">Mensajes directos</h2>
            {list.length === 0 && <p className="muted dm-empty">{convs.length === 0 ? 'Aún no hay personas con las que escribir.' : 'Ninguna conversación coincide.'}</p>}
            {list.map(c => (
              <button key={c.user.id} className={`dm-item${c.user.id === otherId ? ' active' : ''}`} aria-current={c.user.id === otherId ? 'true' : undefined} onClick={() => nav(`/messages/${c.user.id}`)}>
                <Avatar name={c.user.name} userId={c.user.id} size="lg" />
                <span className="meta"><strong>{c.user.name}</strong><small>{c.lastMessage ?? (c.user.role === 'TEACHER' ? 'Profesor' : 'Alumno')}</small></span>
                <span className="faint" style={{ fontSize: 11, textAlign: 'right' }}>{c.lastAt ? timeAgo(c.lastAt) : ''}{c.unread > 0 && <span className="unread-pill" style={{ marginTop: 4, marginLeft: 'auto' }}>{c.unread}<span className="sr-only"> sin leer</span></span>}</span>
              </button>
            ))}
            {courses.length > 0 && <>
              <h2 className="dm-group">Chats de clase</h2>
              {courses.map(c => (
                <Link key={c.id} className="dm-item" to={`/courses/${c.id}/chat`}>
                  <span className="course-av" style={{ background: c.color, width: 40, height: 40, borderRadius: 12, fontSize: 12 }} aria-hidden="true">{c.title.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()}</span>
                  <span className="meta"><strong>{c.title}</strong><small>Chat de la clase · {c.studentCount} {c.studentCount === 1 ? 'alumno' : 'alumnos'}</small></span>
                </Link>
              ))}
            </>}
          </nav>

          <section className="dm-thread" aria-label={active ? `Conversación con ${active.user.name}` : 'Conversación'}>
            {!otherId || !active ? <div className="center muted" style={{ gridRow: '1 / -1' }}>Elige una conversación</div> : (
              <>
                <div className="dm-head">
                  <button className="ghost icon small dm-back" onClick={() => nav('/messages')} aria-label="Volver a las conversaciones"><ArrowLeft size={16} aria-hidden="true" /></button>
                  <Avatar name={active.user.name} userId={active.user.id} /><span className="dm-title">{active.user.name}</span>
                  <span className="badge">{active.user.role === 'TEACHER' ? 'Profesor' : 'Alumno'}</span>
                  <span className="dm-actions">
                    <button className="ghost icon small" aria-pressed={find !== null} aria-label="Buscar en la conversación" onClick={() => setFind(f => f === null ? '' : null)}><Search size={16} aria-hidden="true" /></button>
                    <button className="ghost icon small info-toggle" aria-pressed={info} aria-label={info ? 'Ocultar la información de contacto' : 'Mostrar la información de contacto'} onClick={() => setInfo(v => !v)}><PanelRight size={16} aria-hidden="true" /></button>
                  </span>
                </div>
                {find !== null && (
                  <div className="dm-find">
                    <Search size={14} aria-hidden="true" />
                    <input autoFocus type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="Buscar en esta conversación" aria-label="Buscar en esta conversación" onKeyDown={e => { if (e.key === 'Escape') setFind(null) }} />
                    <span className="faint" aria-live="polite">{find ? `${shown.length} ${shown.length === 1 ? 'resultado' : 'resultados'}` : ''}</span>
                    <button className="ghost icon small" aria-label="Cerrar la búsqueda" onClick={() => setFind(null)}><X size={14} aria-hidden="true" /></button>
                  </div>
                )}
                <div className="dm-log" role="log" aria-live="polite" aria-label="Mensajes">
                  {thread.length === 0 && <p className="muted">Aún no habéis hablado. Escribe el primer mensaje.</p>}
                  {find && shown.length === 0 && <p className="muted">Ningún mensaje contiene «{find}».</p>}
                  {shown.map((m, i) => {
                    const mine = m.senderId === user?.id
                    const newDay = i === 0 || localKey(new Date(shown[i - 1]!.createdAt)) !== localKey(new Date(m.createdAt))
                    return (
                      <Fragment key={m.id}>
                        {newDay && <div className="dm-day" role="separator"><span>{dayLabel(m.createdAt)}</span></div>}
                        <div className={`bubble-dm${mine ? ' mine' : ''}`}>
                          <Highlight text={m.content} query={find ?? ''} />
                          <small>{fmtTime(m.createdAt)}{mine && m.id === lastSeenId && <span className="seen"><CheckCheck size={12} aria-hidden="true" /> Visto</span>}</small>
                        </div>
                      </Fragment>
                    )
                  })}
                  <div ref={end} />
                </div>
                <div>
                  <form className="composer" onSubmit={submit} style={{ marginTop: 8 }}>
                    <input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder={`Escribe a ${active.user.name.split(' ')[0]}`} aria-label="Mensaje privado" />
                    <button className="primary icon" disabled={busy || !text.trim()} aria-label="Enviar"><Send size={15} aria-hidden="true" /></button>
                  </form>
                  <div style={{ padding: '0 var(--sp-md) var(--sp-sm)' }}><ErrorText error={error} /></div>
                </div>
              </>
            )}
          </section>

          {active && info && (
            <aside className="dm-info" aria-label={`Información de ${active.user.name}`}>
              <div className="dm-profile">
                <Avatar name={active.user.name} userId={active.user.id} size="xl" />
                <strong>{active.user.name}</strong>
                <span className="badge">{active.user.role === 'TEACHER' ? 'Profesor' : 'Alumno'}</span>
              </div>
              <h2 className="dm-group">Clases en común</h2>
              {shared === null ? <p className="muted dm-empty">Cargando…</p> : shared.length === 0 ? <p className="muted dm-empty">No se han encontrado clases en común.</p> : (
                <ul className="dm-shared">{shared.map(c => (
                  <li key={c.id}><Link to={`/courses/${c.id}/stream`}><span className="cdot" style={{ background: c.color }} aria-hidden="true" />{c.title}</Link></li>))}</ul>
              )}
              <h2 className="dm-group">Resumen</h2>
              <dl className="kv" style={{ padding: '0 var(--sp-md)' }}>
                <div><dt>Mensajes</dt><dd>{thread.length}</dd></div>
                <div><dt>Primer mensaje</dt><dd style={{ fontSize: 13 }}>{thread[0] ? fmtDate(thread[0].createdAt) : '—'}</dd></div>
              </dl>
              <p className="muted dm-empty" style={{ marginTop: 'var(--sp-md)' }}><Users size={13} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Solo podéis escribiros las personas que compartís una clase. «Visto» indica que la otra persona ha abierto la conversación.</p>
            </aside>
          )}
        </div>
      )}
    </>
  )
}
