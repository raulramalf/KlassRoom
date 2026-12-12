import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, ClipboardCheck, FileText, Megaphone, MessageSquare, Video, type LucideIcon } from 'lucide-react'
import { api, type AppNotification } from '../lib/api'
import { timeAgo } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { FilterPills } from '../components/kit'
import { PageHeader } from '../components/PageHeader'
import { Empty, Spinner } from '../components/ui'

type Cat = 'all' | 'tasks' | 'announcements' | 'messages' | 'files' | 'meetings'
const CATS: { key: Exclude<Cat, 'all'>; label: string; icon: LucideIcon; test: RegExp }[] = [
  { key: 'tasks', label: 'Tareas y notas', icon: ClipboardCheck, test: /tarea|entrega|calificad|nota|vence/i },
  { key: 'announcements', label: 'Anuncios', icon: Megaphone, test: /anuncio|publicaci|coment|material/i },
  { key: 'messages', label: 'Mensajes', icon: MessageSquare, test: /mensaje/i },
  { key: 'files', label: 'Archivos', icon: FileText, test: /archivo/i },
  { key: 'meetings', label: 'Reuniones', icon: Video, test: /reuni|meet/i },
]
export const categoryOf = (n: AppNotification) => CATS.find(c => c.test.test(n.title))?.key ?? 'announcements'

/** Centro de notificaciones: categorías, leídas y sin leer, y acciones claras. */
export default function NotificationsPage() {
  usePageTitle('Notificaciones')
  const nav = useNavigate()
  const [data, setData] = useState<AppNotification[] | null>(null)
  const [cat, setCat] = useState<Cat>('all')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const load = useCallback(() => { api.notifications().then(d => setData(d.items)).catch(() => setData([])) }, [])
  useEffect(load, [load])

  const unread = (data ?? []).filter(n => !n.read).length
  const shown = useMemo(() => (data ?? []).filter(n => (cat === 'all' || categoryOf(n) === cat) && (!onlyUnread || !n.read)), [data, cat, onlyUnread])
  const counts = useMemo(() => Object.fromEntries(CATS.map(c => [c.key, (data ?? []).filter(n => categoryOf(n) === c.key).length])), [data])

  const open = async (n: AppNotification) => { if (!n.read) await api.readNotification(n.id).catch(() => {}); load(); if (n.link) nav(n.link) }
  const mark = async (n: AppNotification) => { await api.readNotification(n.id).catch(() => {}); load() }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Notificaciones' }]} title="Notificaciones" description="Tareas, notas, anuncios, mensajes y avisos de tus clases."
        actions={<button onClick={async () => { await api.readAllNotifications(); load() }} disabled={unread === 0}><CheckCheck size={15} aria-hidden="true" />Marcar todas como leídas</button>} />
      <div className="toolbar">
        <FilterPills label="Categoría" value={cat} onChange={setCat}
          options={[{ key: 'all', label: 'Todas', count: data?.length ?? 0 }, ...CATS.map(c => ({ key: c.key as Cat, label: c.label, count: counts[c.key] ?? 0 }))]} />
        <span className="grow" />
        <label className="row" style={{ gap: 8, fontWeight: 500, color: 'var(--text)' }}><input type="checkbox" style={{ width: 16, height: 16 }} checked={onlyUnread} onChange={e => setOnlyUnread(e.target.checked)} />Solo sin leer ({unread})</label>
      </div>
      {!data ? <Spinner /> : shown.length === 0 ? (
        <Empty icon={<Bell size={22} />}><strong>{onlyUnread ? 'Todo al día' : 'No hay notificaciones'}</strong><span>{onlyUnread ? 'No tienes notificaciones sin leer.' : 'Cuando haya novedades en tus clases, aparecerán aquí.'}</span></Empty>
      ) : (
        <div className="panel"><ul className="notif-list">
          {shown.map(n => {
            const meta = CATS.find(c => c.key === categoryOf(n))!
            const Icon = meta.icon
            return (
              <li key={n.id} className={`notif-row${n.read ? '' : ' unread'}`}>
                <span className="statcard-ico tone-brand" aria-hidden="true" style={{ width: 38, height: 38 }}><Icon size={18} /></span>
                <button className="notif-main" onClick={() => open(n)}>
                  <span className="notif-title">{!n.read && <span className="unread-dot" aria-label="Sin leer" />}{n.title}</span>
                  {n.body && <span className="notif-body">{n.body}</span>}
                  <span className="notif-meta"><span className="badge">{meta.label}</span>{timeAgo(n.createdAt)}</span>
                </button>
                {!n.read && <button className="ghost small" onClick={() => mark(n)}>Marcar como leída</button>}
              </li>
            )
          })}
        </ul></div>
      )}
    </>
  )
}
