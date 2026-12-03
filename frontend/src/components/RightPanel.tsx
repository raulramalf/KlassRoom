import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useRightPanel } from '../lib/rightPanel'

/** Panel derecho (360 px): detalle, hilos, información. Esc lo cierra; en móvil ocupa toda la pantalla. */
export default function RightPanel() {
  const { isOpen, title, content, close } = useRightPanel()
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (isOpen) head.current?.focus() }, [isOpen, title])
  if (!isOpen) return null
  return (
    <aside className="rpanel" aria-label={title}>
      <div className="rpanel-head">
        <h2 ref={head} tabIndex={-1}>{title}</h2>
        <button className="ghost icon small" onClick={close} aria-label="Cerrar panel"><X size={16} aria-hidden="true" /></button>
      </div>
      <div className="rpanel-body">{content}</div>
    </aside>
  )
}
