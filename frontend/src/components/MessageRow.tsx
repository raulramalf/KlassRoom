import type { ReactNode } from 'react'
import { Avatar } from './ui'

export interface MessageRowProps {
  author: string
  authorId?: number
  time: string
  /** Mensaje agrupado con el anterior (mismo autor): sin avatar ni cabecera. */
  grouped?: boolean
  online?: boolean
  quote?: { author: string; preview: string } | null
  children: ReactNode
  reactions?: ReactNode
  actions?: ReactNode
  deleted?: boolean
  highlight?: boolean
}

/** Fila de mensaje estilo workspace: avatar, nombre, hora, texto, reacciones y acciones al pasar el ratón. */
export default function MessageRow({ author, authorId, time, grouped, online, quote, children, reactions, actions, deleted, highlight }: MessageRowProps) {
  return (
    <div className={`m-row${grouped ? ' grouped' : ''}`} style={highlight ? { background: 'var(--accent-soft)' } : undefined}>
      <div className="m-av">{!grouped && <Avatar name={author} userId={authorId} size="lg" presence={online ? 'online' : undefined} />}</div>
      <div style={{ minWidth: 0 }}>
        {!grouped && <div className="m-head"><strong>{author}</strong><small>{time}</small></div>}
        {quote && <div className="m-quote"><strong style={{ fontWeight: 700 }}>{quote.author}</strong> {quote.preview}</div>}
        {deleted ? <div className="m-deleted">Mensaje eliminado</div> : children}
        {!deleted && reactions}
      </div>
      {!deleted && actions && <div className="m-actions">{actions}</div>}
    </div>
  )
}
