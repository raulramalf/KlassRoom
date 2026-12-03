import { useCallback, useEffect, useState } from 'react'
import { API_BASE, tokenStore } from './api'

/**
 * Imágenes protegidas: un <img src> no puede enviar la cabecera Authorization, así que se descargan con el token y se
 * muestran desde una URL local (blob:). Se guardan en memoria por ruta; al cerrar sesión se liberan.
 */
const cache = new Map<string, Promise<string>>()

export function fetchBlobUrl(path: string): Promise<string> {
  let p = cache.get(path)
  if (!p) {
    p = (async () => {
      const token = tokenStore.get()
      const res = await fetch(API_BASE + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      if (!res.ok) throw new Error(String(res.status))
      return URL.createObjectURL(await res.blob())
    })()
    p.catch(() => cache.delete(path))
    cache.set(path, p)
  }
  return p
}

export function clearBlobCache() {
  for (const p of cache.values()) p.then(u => URL.revokeObjectURL(u)).catch(() => {})
  cache.clear()
}

/** URL local de una imagen protegida; null mientras carga o si falla. Con `lazy` espera a que el elemento sea visible. */
export function useBlobUrl(path: string | null, lazy = false): { url: string | null; failed: boolean; ref: (el: Element | null) => void } {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [visible, setVisible] = useState(!lazy)
  const [node, setNode] = useState<Element | null>(null)
  // La ref debe ser ESTABLE: si cambiara en cada render, React la soltaría y volvería a poner, y el observador se
  // desconectaría antes de entregar su primera medición (la imagen no se pediría nunca con re-renders seguidos).
  const ref = useCallback((el: Element | null) => setNode(el), [])

  useEffect(() => {
    if (!lazy || visible || !node) return
    if (!('IntersectionObserver' in window)) { setVisible(true); return }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) setVisible(true) }, { rootMargin: '200px' })
    io.observe(node)
    return () => io.disconnect()
  }, [lazy, visible, node])

  useEffect(() => {
    setUrl(null); setFailed(false)
    if (!path || !visible) return
    let live = true
    fetchBlobUrl(path).then(u => { if (live) setUrl(u) }).catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [path, visible])

  return { url, failed, ref }
}
