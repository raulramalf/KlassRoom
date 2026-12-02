import { useState, type ReactNode } from 'react'
import type { RiskLevel, StepStatus } from '../lib/api'

export const Spinner = () => <div className="center" role="status" aria-label="Cargando"><div className="spinner" /></div>
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>
export const ErrorText = ({ error }: { error: string | null }) => error ? <p className="error" role="alert">{error}</p> : null

export const Logo = () => (
  <svg width="16" height="16" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M20 12v40M20 33l24-21M27 30l18 22" stroke="#E7D7C1" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
)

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
