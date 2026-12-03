import { Send } from 'lucide-react'
import type { ClipboardEvent, FormEvent, ReactNode } from 'react'

interface Props {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  placeholder: string
  label: string
  disabled?: boolean
  /** Barra de respuesta/aviso mostrada sobre el campo. */
  above?: ReactNode
  /** Acciones extra a la derecha (adjuntar, etc.). */
  extra?: ReactNode
  maxLength?: number
  /** Fuerza el estado del botón Enviar (por ejemplo, con archivos listos aunque no haya texto). */
  canSend?: boolean
  onPaste?: (e: ClipboardEvent<HTMLInputElement>) => void
}

/** Barra de composición fija bajo la conversación. */
export default function Composer({ value, onChange, onSubmit, placeholder, label, disabled, above, extra, maxLength = 2000, canSend, onPaste }: Props) {
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit() }
  return (
    <>
      {above}
      <form className="composer" onSubmit={submit}>
        <input value={value} onChange={e => onChange(e.target.value)} maxLength={maxLength} placeholder={placeholder} aria-label={label} onPaste={onPaste} />
        {extra}
        <button className="primary icon" disabled={disabled || !(canSend ?? value.trim().length > 0)} aria-label="Enviar"><Send size={15} aria-hidden="true" /></button>
      </form>
    </>
  )
}
