import { useEffect, useRef, useState } from 'react'
import type { OS } from '../../content/landing'

import { getMotion, trackScrollDepth } from '../../lib/motion'

const reduced = () => getMotion() === 'reduced'

/** Detecta el sistema operativo para destacar el botón de descarga correspondiente. */
export function detectOS(): OS | 'other' {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  const p = `${nav.userAgentData?.platform ?? ''} ${navigator.userAgent}`.toLowerCase()
  if (/android|iphone|ipad|ipod/.test(p)) return 'other'
  if (/win/.test(p)) return 'win'
  if (/mac/.test(p)) return 'mac'
  if (/linux|x11|cros/.test(p)) return 'linux'
  return 'other'
}

/** Entrada con profundidad (sube desde atrás y se endereza) al aparecer en pantalla. Sin movimiento si se ha reducido. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || reduced() || !('IntersectionObserver' in window)) { setShown(true); return }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setShown(true); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return { ref, className: `reveal${shown ? ' in' : ''}` }
}

/** Expone --sp (0–1) con el avance del desplazamiento para que el CSS incline la maqueta del hero. */
export function useScrollDepth<T extends HTMLElement>(scroller: () => HTMLElement | null) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const host = scroller()
    if (!host || !ref.current) return
    return trackScrollDepth(host, ref.current)
  }, [scroller])
  return ref
}
