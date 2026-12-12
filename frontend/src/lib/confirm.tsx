import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Modal } from '../components/ui'

export interface ConfirmOptions {
  title: string
  message: ReactNode
  confirmLabel?: string
  /** Acción destructiva: el botón de confirmar se muestra en rojo y el foco inicial va a «Cancelar». */
  danger?: boolean
}

type Ask = (o: ConfirmOptions) => Promise<boolean>
const Ctx = createContext<Ask>(() => Promise.resolve(false))

/** Diálogo de confirmación propio (accesible, con trampa de foco) en lugar de `window.confirm`. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((v: boolean) => void) | null>(null)
  const ask = useCallback<Ask>(o => new Promise(res => { resolver.current?.(false); resolver.current = res; setOpts(o) }), [])
  const close = useCallback((v: boolean) => { resolver.current?.(v); resolver.current = null; setOpts(null) }, [])
  return (
    <Ctx.Provider value={ask}>
      {children}
      {opts && (
        <Modal title={opts.title} onClose={() => close(false)}>
          <div className="stack" style={{ marginTop: 'var(--sp-sm)' }}>
            <div className="confirm-msg">{opts.message}</div>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 'var(--sp-sm)' }}>
              <button autoFocus={opts.danger} onClick={() => close(false)}>Cancelar</button>
              <button className={opts.danger ? 'danger solid' : 'primary'} autoFocus={!opts.danger} onClick={() => close(true)}>{opts.confirmLabel ?? 'Confirmar'}</button>
            </div>
          </div>
        </Modal>
      )}
    </Ctx.Provider>
  )
}

export const useConfirm = () => useContext(Ctx)
