import { useSyncExternalStore } from 'react'

/**
 * Movimiento espacial de la interfaz.
 *
 * "Realidad aumentada" aquí significa profundidad simulada con CSS 3D, no WebXR ni cámara: capas con paralaje que
 * siguen al puntero (o al giroscopio del móvil, donde el sistema lo entrega sin pedir permiso), tarjetas que se inclinan
 * y un haz de luz que acompaña al cursor. Todo se apaga con "Reducir movimiento" o con prefers-reduced-motion.
 *
 * Marcado en el HTML (sin lógica en los componentes):
 *   data-tilt="6"   inclina el elemento hasta ±6° hacia el puntero y expone --mx/--my para el haz de luz
 *   data-spot       solo el haz de luz (--mx/--my), sin inclinación
 *   data-stage      contenedor de capas: expone --px/--py en [-1, 1] para el paralaje de sus hijos
 */
export type MotionMode = 'full' | 'reduced'
const KEY = 'klassroom.motion'
const root = document.documentElement

const read = (): string | null => { try { return localStorage.getItem(KEY) } catch { return null } }
const write = (v: string) => { try { localStorage.setItem(KEY, v) } catch { /* sin storage */ } }
const osReduces = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let mode: MotionMode = (read() as MotionMode | null) ?? (osReduces() ? 'reduced' : 'full')
if (mode !== 'full' && mode !== 'reduced') mode = 'full'
root.dataset.motion = mode

const listeners = new Set<() => void>()
export const getMotion = (): MotionMode => mode
export function setMotion(next: MotionMode) {
  mode = next
  root.dataset.motion = next
  write(next)
  if (next === 'reduced') resetAll()
  listeners.forEach(l => l())
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** Estado compartido: todos los componentes ven el mismo valor. */
export function useMotion() {
  const m = useSyncExternalStore(subscribe, getMotion, getMotion)
  return { motion: m, full: m === 'full', toggle: () => setMotion(m === 'full' ? 'reduced' : 'full') }
}

// Sigue la preferencia del sistema mientras la persona no haya elegido nada.
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { if (read() === null) setMotion(e.matches ? 'reduced' : 'full') })

const enabled = () => root.dataset.motion !== 'reduced'
const clamp = (n: number, lo = -1, hi = 1) => Math.min(hi, Math.max(lo, n))

let raf = 0
let queue: Array<() => void> = []
const schedule = (f: () => void) => { queue.push(f); if (!raf) raf = requestAnimationFrame(() => { raf = 0; const q = queue; queue = []; q.forEach(fn => fn()) }) }

let hot: HTMLElement | null = null
const clearHot = (el: HTMLElement) => { el.removeAttribute('data-hover'); for (const v of ['--rx', '--ry', '--mx', '--my']) el.style.removeProperty(v) }
const stages = () => document.querySelectorAll<HTMLElement>('[data-stage]')
const setStage = (px: number, py: number) => stages().forEach(s => { s.style.setProperty('--px', px.toFixed(3)); s.style.setProperty('--py', py.toFixed(3)) })

function resetAll() {
  if (hot) { clearHot(hot); hot = null }
  setStage(0, 0)
}

let started = false
/** Registra los oyentes globales una sola vez (delegación de eventos: coste constante aunque haya muchas tarjetas). */
export function initSpatialFx() {
  if (started) return
  started = true

  document.addEventListener('pointermove', e => {
    if (!enabled() || e.pointerType === 'touch') return
    const target = e.target instanceof Element ? e.target : null
    const el = target?.closest<HTMLElement>('[data-tilt],[data-spot]') ?? null
    if (el !== hot) {
      if (hot) clearHot(hot)
      hot = el
      el?.setAttribute('data-hover', '')
    }
    const x = e.clientX, y = e.clientY
    if (el) {
      const r = el.getBoundingClientRect()
      const px = clamp((x - r.left) / (r.width || 1), 0, 1), py = clamp((y - r.top) / (r.height || 1), 0, 1)
      const max = Number(el.dataset.tilt) || 0
      schedule(() => {
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
        if (max) {
          el.style.setProperty('--rx', `${((0.5 - py) * 2 * max).toFixed(2)}deg`)
          el.style.setProperty('--ry', `${((px - 0.5) * 2 * max).toFixed(2)}deg`)
        }
      })
    }
    if (stages().length) {
      const px = clamp((x / window.innerWidth) * 2 - 1), py = clamp((y / window.innerHeight) * 2 - 1)
      schedule(() => setStage(px, py))
    }
  }, { passive: true })

  // Al salir de la ventana, todo vuelve a su sitio con una transición suave.
  document.documentElement.addEventListener('pointerleave', () => resetAll())

  // Giroscopio (móviles): se escucha siempre, sin pedir permiso. Donde el sistema lo exige de forma explícita (Safari en iOS)
  // el evento simplemente no llega y las capas quedan quietas; no se muestra ningún aviso del sistema por esto.
  if ('DeviceOrientationEvent' in window && window.matchMedia('(pointer: coarse)').matches) {
    window.addEventListener('deviceorientation', e => {
      if (!enabled() || e.gamma == null || e.beta == null) return
      const px = clamp(e.gamma / 28), py = clamp((e.beta - 50) / 28)
      schedule(() => setStage(px, py))
    }, { passive: true })
  }
}

/** Progreso de desplazamiento (0–1) del primer alto de pantalla, expuesto como --sp para efectos de profundidad. */
export function trackScrollDepth(host: HTMLElement, target: HTMLElement) {
  let ticking = false
  const on = () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => { ticking = false; target.style.setProperty('--sp', clamp(host.scrollTop / (window.innerHeight * 0.8), 0, 1).toFixed(3)) })
  }
  host.addEventListener('scroll', on, { passive: true })
  on()
  return () => host.removeEventListener('scroll', on)
}
