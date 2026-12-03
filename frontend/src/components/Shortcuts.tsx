import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from './ui'

const ROWS: [string, string][] = [
  ['Buscar cursos, tareas y personas', 'Ctrl K  ó  /'],
  ['Ir a Inicio', 'G  luego  H'],
  ['Ir a Explorar', 'G  luego  E'],
  ['Atrás / adelante en el historial', 'Ctrl [  /  Ctrl ]'],
  ['Mostrar u ocultar la barra lateral', 'Ctrl \\'],
  ['Ir a Mensajes', 'G  luego  M'],
  ['Ir al Calendario', 'G  luego  C'],
  ['Ir a Pendientes', 'G  luego  T'],
  ['Ir a Ajustes', 'G  luego  S'],
  ['Mostrar esta ayuda', '?'],
  ['Cerrar el panel derecho, ventanas y menús', 'Esc'],
]

export function ShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Atajos de teclado" onClose={onClose}>
      <div>{ROWS.map(([label, keys]) => <div key={label} className="shortcut"><span>{label}</span><kbd>{keys}</kbd></div>)}</div>
    </Modal>
  )
}

/** Atajos globales. Se ignoran mientras se escribe en un campo. */
export function useShortcuts(openHelp: () => void, opts: { toggleSidebar?: () => void } = {}) {
  const nav = useNavigate()
  const lastG = useRef(0)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (e.key === '[') { e.preventDefault(); nav(-1) }
        else if (e.key === ']') { e.preventDefault(); nav(1) }
        else if (e.key === '\\') { e.preventDefault(); opts.toggleSidebar?.() }
        return
      }
      if (e.altKey) return
      const t = e.target as HTMLElement
      if (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      if (e.key === '?') { e.preventDefault(); openHelp(); return }
      if (e.key === '/') { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true })); return }
      if (e.key === 'g') { lastG.current = Date.now(); return }
      if (Date.now() - lastG.current < 1200) {
        const to: Record<string, string> = { h: '/', e: '/explore', m: '/messages', c: '/calendar', t: '/todo', s: '/settings' }
        const dest = to[e.key]
        if (dest) { e.preventDefault(); lastG.current = 0; nav(dest) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [nav, openHelp, opts])
}
