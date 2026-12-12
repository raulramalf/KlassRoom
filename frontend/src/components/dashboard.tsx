import { Link } from 'react-router-dom'
import { CalendarClock, ClipboardCheck, FileText, MessageSquare, Megaphone, Star } from 'lucide-react'
import type { ActivityItem, CalendarItem, TodoItem } from '../lib/api'
import { fmtDateTime, localKey, timeAgo } from '../lib/format'
import { Avatar, Empty } from './ui'

const ICON = { POST: Megaphone, COMMENT: MessageSquare, SUBMISSION: ClipboardCheck, GRADE: Star, MESSAGE: MessageSquare } as const

/** Cronología de actividad reciente de todas las clases. */
export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) return <Empty icon={<FileText size={20} />}>Aún no hay actividad reciente.</Empty>
  return (
    <ul className="activity">
      {items.map((a, i) => {
        const Icon = ICON[a.kind]
        return (
          <li key={i}>
            <Link to={a.link} className="activity-row">
              {a.actorId ? <Avatar name={a.actorName} userId={a.actorId} size="sm" /> : <span className="activity-ico" aria-hidden="true"><Icon size={14} /></span>}
              <span className="activity-text"><strong>{a.actorName}</strong> {a.text}<small><span className="cdot" style={{ background: a.courseColor, display: 'inline-block', marginRight: 6 }} aria-hidden="true" />{a.courseTitle} · {timeAgo(a.at)}</small></span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

const DAY = new Intl.DateTimeFormat('es', { weekday: 'short' })

/** Semana actual de lunes a domingo con las entregas y eventos de cada día. */
export function WeekStrip({ items, from }: { items: CalendarItem[]; from: Date }) {
  const days = Array.from({ length: 7 }, (_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i))
  const today = localKey(new Date())
  const byDay = new Map<string, CalendarItem[]>()
  for (const it of items) { const k = localKey(new Date(it.at)); byDay.set(k, [...(byDay.get(k) ?? []), it]) }
  return (
    <ol className="weekstrip" aria-label="Semana actual">
      {days.map(d => {
        const k = localKey(d), list = byDay.get(k) ?? []
        return (
          <li key={k} className={k === today ? 'today' : ''}>
            <Link to="/calendar" aria-label={`${DAY.format(d)} ${d.getDate()}: ${list.length} ${list.length === 1 ? 'evento' : 'eventos'}`}>
              <span className="wd">{DAY.format(d).replace('.', '')}</span>
              <span className="dn">{d.getDate()}</span>
              <span className="wk-evs">{list.slice(0, 3).map(it => <i key={it.id} style={{ background: it.courseColor }} title={it.title} />)}{list.length > 3 && <small>+{list.length - 3}</small>}</span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}

/** Entregas y vencimientos próximos (del alumno) o por calificar (del profesor). */
export function DeadlineList({ items, teacher }: { items: TodoItem[]; teacher: boolean }) {
  if (items.length === 0) return <Empty icon={<CalendarClock size={20} />}>{teacher ? 'No hay entregas por calificar.' : 'No tienes tareas pendientes. ¡Buen trabajo!'}</Empty>
  return (
    <div>
      {items.slice(0, 6).map(t => (
        <Link key={`${t.kind}${t.assignmentId}`} className="row-item" to={`/courses/${t.courseId}/assignments?tarea=${t.assignmentId}`}>
          <span className="dot-lg" style={{ background: t.courseColor }} aria-hidden="true" />
          <div className="grow"><span className="t">{t.title}</span><small>{t.courseTitle}</small></div>
          {t.kind === 'GRADE' ? <span className="badge warn">{t.pendingCount} por calificar</span>
            : <span className={`badge ${t.overdue ? 'danger' : ''}`}>{t.overdue ? 'Atrasada · ' : ''}{fmtDateTime(t.dueDate)}</span>}
        </Link>
      ))}
    </div>
  )
}
