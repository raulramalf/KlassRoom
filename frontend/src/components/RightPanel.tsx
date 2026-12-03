import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useRightPanel } from '../lib/rightPanel'

/** Panel derecho (360 px): detalle, hilos, información. Esc lo cierra; en móvil ocupa casi toda la pantalla.
 *  Al cerrarse sigue montado unos 300 ms para poder animar su salida (la columna se recoge a la vez). */
export default function RightPanel() {
  const { isOpen, title, content, close } = useRightPanel()
  const head = useRef<HTMLHeadingElement>(null)
  const last = useRef<{ title: string; content: ReactNode }>({ title: '', content: null })
  const [mounted, setMounted] = useState(isOpen)
  if (isOpen) last.current = { title, content }
  useEffect(() => {
    if (isOpen) { setMounted(true); return }
    const t = window.setTimeout(() => setMounted(false), 320)
    return () => window.clearTimeout(t)
  }, [isOpen])
  useEffect(() => { if (isOpen) head.current?.focus() }, [isOpen, title])
  if (!isOpen && !mounted) return null
  const shown = isOpen ? { title, content } : last.current
  return (
    <aside className="rpanel" aria-label={shown.title} data-closing={isOpen ? undefined : ''} aria-hidden={isOpen ? undefined : true}>
      <div className="rpanel-head">
        <h2 ref={head} tabIndex={-1}>{shown.title}</h2>
        <button className="ghost icon small" onClick={close} aria-label="Cerrar panel" tabIndex={isOpen ? 0 : -1}><X size={16} aria-hidden="true" /></button>
      </div>
      <div className="rpanel-body">{shown.content}</div>
    </aside>
  )
}
