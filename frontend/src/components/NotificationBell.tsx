import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { api, type Notifications } from '../lib/api'
import { timeAgo } from '../lib/format'
import { useDismiss } from './ui'

export default function NotificationBell() {
  const [data, setData] = useState<Notifications>({ unread: 0, items: [] })
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)

  const load = useCallback(() => { api.notifications().then(setData).catch(() => {}) }, [])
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
      <button className="tb" onClick={() => { setOpen(o => !o); if (!open) load() }} aria-label={`Notificaciones${data.unread ? `, ${data.unread} sin leer` : ''}`} aria-expanded={open}>
        <Bell size={18} />{data.unread > 0 && <span className="bell-badge">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="dropdown" role="dialog" aria-label="Notificaciones">
          <div className="dropdown-head"><strong>Notificaciones</strong><button className="ghost small" disabled={data.unread === 0} onClick={readAll}>Marcar todas como leídas</button></div>
          {data.items.length === 0 && <p className="muted" style={{ padding: 20, textAlign: 'center' }}>No tienes notificaciones.</p>}
          {data.items.map(n => (
            <button key={n.id} className={`notif${n.read ? '' : ' unread'}`} onClick={() => openItem(n.id, n.link, n.read)}>
              <strong>{n.title}</strong>
              {n.body && <span className="muted">{n.body}</span>}
              <span className="faint" style={{ fontSize: 11 }}>{timeAgo(n.createdAt)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
