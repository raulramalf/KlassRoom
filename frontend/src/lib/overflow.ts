import { useEffect, useRef } from 'react'
import { getMotion } from './motion'

/**
 * Barra con desplazamiento horizontal (pestañas): marca con data-fade-l / data-fade-r si hay más contenido a cada lado
 * (el CSS lo convierte en un degradado en el borde) y lleva a la vista la pestaña activa al cambiar `key`.
 */
export function useOverflowFade<T extends HTMLElement>(key: unknown) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      el.dataset.fadeL = el.scrollLeft > 4 ? '1' : ''
      el.dataset.fadeR = el.scrollLeft + el.clientWidth < el.scrollWidth - 4 ? '1' : ''
    }
    const active = el.querySelector<HTMLElement>('.active')
    if (active) el.scrollTo({ left: active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2, behavior: getMotion() === 'full' ? 'smooth' : 'auto' })
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => { el.removeEventListener('scroll', update); ro.disconnect() }
  }, [key])
  return ref
}
