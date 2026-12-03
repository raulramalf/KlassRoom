import { Send } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'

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
}

/** Barra de composición fija bajo la conversación. */
export default function Composer({ value, onChange, onSubmit, placeholder, label, disabled, above, extra, maxLength = 2000 }: Props) {
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit() }
  return (
    <>
      {above}
      <form className="composer" onSubmit={submit}>
        <input value={value} onChange={e => onChange(e.target.value)} maxLength={maxLength} placeholder={placeholder} aria-label={label} />
        {extra}
        <button className="primary icon" disabled={disabled || !value.trim()} aria-label="Enviar"><Send size={15} aria-hidden="true" /></button>
      </form>
    </>
  )
}
