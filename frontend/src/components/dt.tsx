import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, EllipsisVertical } from 'lucide-react'

export type Dir = 'asc' | 'desc'

/** Cabecera de columna ordenable (botón con aria-sort en la celda). */
export function SortTh({ id, label, sort, dir, onSort, className }: { id: string; label: string; sort: string; dir: Dir; onSort: (id: string) => void; className?: string }) {
  const on = sort === id
  return (
    <th scope="col" className={className} aria-sort={on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button className="sort" onClick={() => onSort(id)}>{label}{on && (dir === 'asc' ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" />)}</button>
    </th>
  )
}

/** Pie de tabla: rango mostrado, tamaño de página y navegación. */
export function Pager({ page, size, total, totalPages, onPage, onSize }: { page: number; size: number; total: number; totalPages: number; onPage: (p: number) => void; onSize?: (s: number) => void }) {
  const from = total === 0 ? 0 : page * size + 1
  const to = Math.min(total, (page + 1) * size)
  return (
    <div className="dt-foot">
      <span aria-live="polite">{total === 0 ? 'Sin resultados' : `${from}–${to} de ${total}`}</span>
      <div className="row" style={{ gap: 'var(--sp-sm)' }}>
        {onSize && (
          <label className="pager-size">Filas
            <select value={size} onChange={e => onSize(Number(e.target.value))}>{[10, 20, 50].map(n => <option key={n} value={n}>{n}</option>)}</select>
          </label>
        )}
        <button className="icon" aria-label="Página anterior" disabled={page <= 0} onClick={() => onPage(page - 1)}><ChevronLeft size={16} aria-hidden="true" /></button>
        <span className="pager-page">Página {totalPages === 0 ? 0 : page + 1} de {totalPages}</span>
        <button className="icon" aria-label="Página siguiente" disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)}><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
    </div>
  )
}

export interface MenuAction { label: string; icon?: ReactNode; danger?: boolean; disabled?: boolean; onSelect: () => void }

/**
 * Menú contextual de fila. Se pinta en un portal con posición fija para que el scroll de la tabla no lo recorte;
 * se cierra con Esc, clic fuera o al tabular, y se navega con las flechas.
 */
export function RowMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const close = useCallback((refocus = true) => { setOpen(false); if (refocus) btn.current?.focus() }, [])

  useLayoutEffect(() => {
    if (!open || !btn.current || !menu.current) return
    const b = btn.current.getBoundingClientRect(), m = menu.current.getBoundingClientRect()
    const below = b.bottom + 6 + m.height <= window.innerHeight - 8
    setPos({ top: below ? b.bottom + 6 : Math.max(8, b.top - 6 - m.height), left: Math.max(8, Math.min(b.right - m.width, window.innerWidth - m.width - 8)) })
  }, [open])

  const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not(:disabled)') ?? [])

  // Cierre por clic fuera / scroll / resize y teclado. Se escucha en el documento para que funcione aunque el foco no esté dentro.
  useEffect(() => {
    if (!open) { setPos(null); return }
    const onDown = (e: MouseEvent) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) close(false) }
    const onScroll = () => close(false)
    const onKey = (e: KeyboardEvent) => {
      const list = items(), i = list.indexOf(document.activeElement as HTMLElement)
      if (e.key === 'Escape') { e.preventDefault(); close() }
      else if (e.key === 'Tab') close(false)
      else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length]?.focus() }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length]?.focus() }
      else if (e.key === 'Home') { e.preventDefault(); list[0]?.focus() }
      else if (e.key === 'End') { e.preventDefault(); list[list.length - 1]?.focus() }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onScroll)
    document.addEventListener('scroll', onScroll, true)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); window.removeEventListener('resize', onScroll); document.removeEventListener('scroll', onScroll, true) }
  }, [open, close])

  // El foco solo puede entrar cuando el menú ya es visible (antes está oculto mientras se calcula su posición).
  useEffect(() => { if (open && pos) items()[0]?.focus() }, [open, pos !== null]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <button ref={btn} className="ghost icon" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}><EllipsisVertical size={16} aria-hidden="true" /></button>
      {open && createPortal(
        <div role="region" aria-label={label}>
          <div ref={menu} role="menu" aria-label={label} className="rowmenu" style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}>
            {actions.map(a => (
              <button key={a.label} role="menuitem" className={`menu-item${a.danger ? ' danger' : ''}`} disabled={a.disabled}
                onClick={() => { close(false); a.onSelect() }}>{a.icon}{a.label}</button>
            ))}
          </div>
        </div>, document.body)}
    </>
  )
}
