import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { RiskLevel, StepStatus } from '../lib/api'

export const Spinner = () => <div className="center" role="status" aria-label="Cargando"><div className="spinner" /></div>
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>
export const ErrorText = ({ error }: { error: string | null }) => error ? <p className="error" role="alert">{error}</p> : null

export const Logo = () => (
  <svg width="16" height="16" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M20 12v40M20 33l24-21M27 30l18 22" stroke="#E7D7C1" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
)

/** Icono cuadrado del curso con sus iniciales (como los equipos de Teams). */
export function CourseAvatar({ title, color, size = 'md' }: { title: string; color: string; size?: 'md' | 'lg' }) {
  const initials = title.split(/\s+/).filter(w => w.length > 1 || /\d/.test(w)).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || title.slice(0, 2).toUpperCase()
  return <span className={`course-av${size === 'lg' ? ' lg' : ''}`} style={{ background: color }} aria-hidden="true">{initials}</span>
}

const AVATAR_COLORS = ['#8C1C13', '#BF4342', '#B07A3A', '#5B7F6B', '#4A6D8C', '#7A5C8E', '#6B5B53']
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('')
  return <span className={`avatar${size === 'md' ? '' : ' ' + size}`} style={{ background: AVATAR_COLORS[h % AVATAR_COLORS.length] }} aria-hidden="true">{initials}</span>
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}>
        <div className="row between"><h2 style={{ fontSize: 17 }}>{title}</h2><button className="ghost icon" onClick={onClose} aria-label="Cerrar"><X size={16} /></button></div>
        {children}
      </div>
    </div>
  )
}

/** Cierra un popup al hacer clic fuera o pulsar Escape. */
export function useDismiss<T extends HTMLElement>(open: boolean, close: () => void) {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, close])
  return ref
}

const stepLabel: Record<StepStatus, string> = {
  MASTERED: 'Dominada', IN_PROGRESS: 'Necesita refuerzo', UNLOCKED: 'Disponible', LOCKED: 'Bloqueada',
}
const stepClass: Record<StepStatus, string> = { MASTERED: 'ok', IN_PROGRESS: 'warn', UNLOCKED: 'brand', LOCKED: '' }
export const StepBadge = ({ status }: { status: StepStatus }) => <span className={`badge ${stepClass[status]}`}>{stepLabel[status]}</span>

const riskLabel: Record<RiskLevel, string> = { LOW: 'Riesgo bajo', MEDIUM: 'Riesgo medio', HIGH: 'Riesgo alto' }
const riskClass: Record<RiskLevel, string> = { LOW: 'ok', MEDIUM: 'warn', HIGH: 'danger' }
export const RiskBadge = ({ level }: { level: RiskLevel }) => <span className={`badge ${riskClass[level]}`}>{riskLabel[level]}</span>

/** Ejecuta una acción async mostrando/limpiando errores. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true); setError(null)
    try { return await fn() }
    catch (e) { setError(e instanceof Error ? e.message : 'Error inesperado'); return undefined }
    finally { setBusy(false) }
  }
  return { busy, error, run, setError }
}
