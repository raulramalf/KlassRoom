import { useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

/** Tarjeta de estadística: icono con tinte, etiqueta, cifra y pista opcional. Si lleva `to`, es un enlace. */
export function StatCard({ icon: Icon, label, value, hint, tone = 'brand', to }: { icon: LucideIcon; label: string; value: ReactNode; hint?: ReactNode; tone?: 'brand' | 'ok' | 'warn' | 'danger' | 'info'; to?: string }) {
  const body = (
    <>
      <span className={`statcard-ico tone-${tone}`} aria-hidden="true"><Icon size={20} /></span>
      <div className="statcard-body">
        <span className="statcard-label">{label}</span>
        <span className="statcard-value">{value}</span>
        {hint && <span className="statcard-hint">{hint}</span>}
      </div>
    </>
  )
  return to ? <Link to={to} className="statcard link">{body}</Link> : <div className="statcard">{body}</div>
}

/** Fila de filtros tipo píldora (una sola opción activa). */
export function FilterPills<T extends string>({ value, options, onChange, label }: { value: T; options: { key: T; label: string; count?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="pills" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.key} className={`pill${value === o.key ? ' on' : ''}`} aria-pressed={value === o.key} onClick={() => onChange(o.key)}>
          {o.label}{o.count !== undefined && <span className="pill-count">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Tarjeta con título, acción opcional y contenido (listas, gráficos…). */
export function Panel({ title, action, children, flush, id }: { title: string; action?: ReactNode; children: ReactNode; flush?: boolean; id?: string }) {
  const hid = id ?? `p-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <section className="panel" aria-labelledby={hid}>
      <header className="panel-head"><h2 id={hid}>{title}</h2>{action}</header>
      <div className={flush ? 'panel-body flush' : 'panel-body'}>{children}</div>
    </section>
  )
}

/** Marca de estado con color semántico (el texto siempre dice el estado: nunca solo el color). */
export function StatusBadge({ tone, children }: { tone: 'ok' | 'warn' | 'danger' | 'info' | 'brand' | 'neutral'; children: ReactNode }) {
  return <span className={`badge ${tone === 'neutral' ? '' : tone}`}>{children}</span>
}

/** Campo de formulario unificado: etiqueta, indicador de obligatorio, ayuda y error asociados al control por ARIA. */
export function Field({ label, required, error, hint, children }: {
  label: string; required?: boolean; error?: string | null; hint?: ReactNode
  children: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string; 'aria-required'?: boolean }) => ReactNode
}) {
  const id = useId()
  const note = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}{required && <span className="req" aria-hidden="true"> *</span>}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note, 'aria-required': required || undefined })}
      {error ? <small id={`${id}-err`} className="field-error" role="alert">{error}</small> : hint ? <small id={`${id}-hint`} className="field-hint">{hint}</small> : null}
    </div>
  )
}
