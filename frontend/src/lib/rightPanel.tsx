import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

interface PanelState { title: string; content: ReactNode }
interface Ctx { isOpen: boolean; title: string; content: ReactNode | null; open: (title: string, content: ReactNode) => void; close: () => void }

const RightPanelCtx = createContext<Ctx | null>(null)

/** Panel derecho contextual (detalle, hilos, información). Se cierra con Esc y devuelve el foco a quien lo abrió. */
export function RightPanelProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PanelState | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  const open = useCallback((title: string, content: ReactNode) => {
    if (!state) opener.current = document.activeElement as HTMLElement | null
    setState({ title, content })
  }, [state])
  const close = useCallback(() => {
    setState(null)
    opener.current?.focus?.()
    opener.current = null
  }, [])

  useEffect(() => {
    if (!state) return
    const onKey = (e: KeyboardEvent) => {
      // Con un diálogo o la paleta abiertos, Esc cierra primero esos.
      if (e.key === 'Escape' && !document.querySelector('.overlay')) close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state, close])

  const value = useMemo<Ctx>(() => ({ isOpen: !!state, title: state?.title ?? '', content: state?.content ?? null, open, close }), [state, open, close])
  return <RightPanelCtx.Provider value={value}>{children}</RightPanelCtx.Provider>
}

export function useRightPanel(): Ctx {
  const v = useContext(RightPanelCtx)
  if (!v) throw new Error('useRightPanel fuera de RightPanelProvider')
  return v
}
