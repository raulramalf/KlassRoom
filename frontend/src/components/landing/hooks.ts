import { useEffect, useRef, useState } from 'react'
import type { OS } from '../../content/landing'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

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

/** Entrada suave (fade + 8 px) al aparecer en pantalla. Sin movimiento si el usuario lo ha desactivado. */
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

/** Parallax muy ligero (máx. ±14 px) para el mockup del hero. */
export function useParallax<T extends HTMLElement>(scroller: () => HTMLElement | null) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const host = scroller()
    if (!host || !ref.current || reduced()) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => { if (ref.current) ref.current.style.transform = `translateY(${Math.min(14, host.scrollTop * 0.04)}px)` })
    }
    host.addEventListener('scroll', onScroll, { passive: true })
    return () => { host.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [scroller])
  return ref
}
