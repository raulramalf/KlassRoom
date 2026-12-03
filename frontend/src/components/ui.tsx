import { useAvatars } from '../lib/avatars'
import { useBlobUrl } from '../lib/blob'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Inbox, X } from 'lucide-react'
import type { RiskLevel, StepStatus } from '../lib/api'

/** Esqueleto de carga (mantiene el nombre Spinner por compatibilidad con las pantallas existentes). */
export const Spinner = () => <div className="skeleton" role="status" aria-label="Cargando"><i /><i /><i /></div>
export const Empty = ({ children, icon }: { children: ReactNode; icon?: ReactNode }) => (
  <div className="empty"><span className="empty-ico">{icon ?? <Inbox size={22} />}</span><div>{children}</div></div>
)
export const ErrorText = ({ error }: { error: string | null }) => error ? <p className="error" role="alert">{error}</p> : null

/** Monograma tipográfico: una letra en un cuadrado, sin ilustración. */
export const Mark = () => <span className="mark" aria-hidden="true">K</span>

/** Marca los bloques que muestran datos de ejemplo (aún no conectados a la lógica real). */
export const ExampleTag = ({ children = 'Datos de ejemplo' }: { children?: ReactNode }) => <span className="badge example">{children}</span>

/** Icono cuadrado del curso con sus iniciales (como los equipos de Teams). */
export function CourseAvatar({ title, color, size = 'md' }: { title: string; color: string; size?: 'md' | 'lg' }) {
  const initials = title.split(/\s+/).filter(w => w.length > 1 || /\d/.test(w)).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || title.slice(0, 2).toUpperCase()
  return <span className={`course-av${size === 'lg' ? ' lg' : ''}`} style={{ background: color }} aria-hidden="true">{initials}</span>
}

const AVATAR_COLORS = ['#2B3A9E', '#0F766E', '#6D28D9', '#BE185D', '#B45309', '#15803D', '#0E7490']
/** Persona con iniciales o, si tiene foto de perfil y la puedo ver (se indica `userId`), su foto. */
export function Avatar({ name, size = 'md', presence, userId }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl'; presence?: 'online' | 'off'; userId?: number }) {
  const { versions } = useAvatars()
  const version = userId != null ? versions[userId] : undefined
  const { url, ref } = useBlobUrl(version ? `/api/users/${userId}/avatar?v=${version}` : null, true)
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('')
  return (
    <span ref={ref} className={`avatar${size === 'md' ? '' : ' ' + size}`} style={{ background: AVATAR_COLORS[h % AVATAR_COLORS.length] }} aria-hidden="true">
      {url ? <img src={url} alt="" /> : initials}{presence && <span className={`pres${presence === 'off' ? ' off' : ''}`} />}
    </span>
  )
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** Diálogo accesible: atrapa el foco con Tab, se cierra con Escape y devuelve el foco al elemento que lo abrió. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const first = box.current?.querySelector<HTMLElement>('[autofocus],input,textarea,select') ?? box.current?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab' || !box.current) return
      const items = Array.from(box.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const a = items[0]!, z = items[items.length - 1]!
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); previous?.focus?.() }
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className={`modal${wide ? ' wide' : ''}`} ref={box} role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}>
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
