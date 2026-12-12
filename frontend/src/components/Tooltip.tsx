import { cloneElement, useCallback, useEffect, useId, useRef, useState, type ReactElement } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  label: string
  /** Si es true no se muestra (por ejemplo cuando la etiqueta ya está visible en pantalla). */
  disabled?: boolean
  side?: 'right' | 'bottom'
  children: ReactElement<{ onMouseEnter?: (e: React.MouseEvent) => void; onMouseLeave?: (e: React.MouseEvent) => void; onFocus?: (e: React.FocusEvent) => void; onBlur?: (e: React.FocusEvent) => void; 'aria-describedby'?: string }>
}

/**
 * Tooltip en un portal (no lo recortan los contenedores con scroll, como la barra lateral plegada).
 * Aparece al pasar el ratón o al enfocar con teclado, y se cierra con Esc.
 */
export default function Tooltip({ label, disabled, side = 'right', children }: Props) {
  const id = useId()
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const timer = useRef<number>(0)
  const target = useRef<HTMLElement | null>(null)

  const show = useCallback((el: HTMLElement) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const r = el.getBoundingClientRect()
      setPos(side === 'right' ? { x: r.right + 10, y: r.top + r.height / 2 } : { x: r.left + r.width / 2, y: r.bottom + 8 })
    }, 250)
  }, [side])
  const hide = useCallback(() => { window.clearTimeout(timer.current); setPos(null) }, [])
  useEffect(() => {
    if (!pos) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') hide() }
    window.addEventListener('keydown', onKey); window.addEventListener('scroll', hide, true)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('scroll', hide, true) }
  }, [pos, hide])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  if (disabled) return children
  const child = children
  return (
    <>
      {cloneElement(child, {
        onMouseEnter: (e: React.MouseEvent) => { target.current = e.currentTarget as HTMLElement; show(target.current); child.props.onMouseEnter?.(e) },
        onMouseLeave: (e: React.MouseEvent) => { hide(); child.props.onMouseLeave?.(e) },
        onFocus: (e: React.FocusEvent) => { if ((e.currentTarget as HTMLElement).matches(':focus-visible')) show(e.currentTarget as HTMLElement); child.props.onFocus?.(e) },
        onBlur: (e: React.FocusEvent) => { hide(); child.props.onBlur?.(e) },
        'aria-describedby': pos ? id : child.props['aria-describedby'],
      })}
      {pos && createPortal(
        <span id={id} role="tooltip" className={`tooltip ${side}`} style={{ left: pos.x, top: pos.y }}>{label}</span>,
        document.body,
      )}
    </>
  )
}
