import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { api, type Notifications } from '../lib/api'
import { timeAgo } from '../lib/format'
import { desktopNotificationsEnabled } from '../lib/prefs'
import { useDismiss } from './ui'

export default function NotificationBell() {
  const [data, setData] = useState<Notifications>({ unread: 0, items: [] })
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)

  const seenMax = useRef<number | null>(null)

  const load = useCallback(() => {
    api.notifications().then(d => {
      setData(d)
      const max = d.items.reduce((m, n) => Math.max(m, n.id), 0)
      // Avisos del sistema para lo nuevo (si el usuario los activó en Ajustes); no en la primera carga.
      if (seenMax.current !== null && desktopNotificationsEnabled()) {
        d.items.filter(n => !n.read && n.id > seenMax.current!).slice(0, 3).forEach(n => {
          try { new Notification(n.title, { body: n.body ?? undefined, tag: `klassroom-${n.id}` }) } catch { /* no disponible */ }
        })
      }
      seenMax.current = Math.max(seenMax.current ?? 0, max)
    }).catch(() => {})
  }, [])
  useEffect(() => {
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [load])

  const openItem = async (id: number, link: string | null, read: boolean) => {
    if (!read) await api.readNotification(id).catch(() => {})
    setOpen(false); load()
    if (link) nav(link)
  }
  const readAll = async () => { await api.readAllNotifications().catch(() => {}); load() }

  return (
    <div className="menu-wrap" ref={ref}>
      <button className="tb" onClick={() => { setOpen(o => !o); if (!open) load() }} aria-expanded={open}>
        <span className="sr-only">Notificaciones</span><Bell size={18} aria-hidden="true" />{data.unread > 0 && <span className="bell-badge">{data.unread > 9 ? '9+' : data.unread}<span className="sr-only"> sin leer</span></span>}
      </button>
      {open && (
        <div className="dropdown" role="dialog" aria-label="Notificaciones">
          <div className="dropdown-head"><strong>Notificaciones</strong><button className="ghost small" disabled={data.unread === 0} onClick={readAll}>Marcar todas como leídas</button></div>
          {data.items.length === 0 && <p className="muted" style={{ padding: 20, textAlign: 'center' }}>No tienes notificaciones.</p>}
          {data.items.slice(0, 6).map(n => (
            <button key={n.id} className={`notif${n.read ? '' : ' unread'}`} onClick={() => openItem(n.id, n.link, n.read)}>
              <strong>{n.title}</strong>
              {n.body && <span className="muted">{n.body}</span>}
              <span className="faint" style={{ fontSize: 11 }}>{timeAgo(n.createdAt)}</span>
            </button>
          ))}
          <div className="dropdown-foot"><button className="ghost small" onClick={() => { setOpen(false); nav('/notifications') }}>Ver todas las notificaciones</button></div>
        </div>
      )}
    </div>
  )
}
