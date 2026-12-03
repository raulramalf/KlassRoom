import { useCallback, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { useBlobUrl } from '../lib/blob'
import { Modal } from './ui'

export interface LightboxItem { id: number; name: string }

/** Visor de imágenes con navegación por teclado (← →) y descarga. Las imágenes se cargan con el token de sesión. */
export default function Lightbox({ items, index, onIndex, onClose, onDownload }: {
  items: LightboxItem[]; index: number; onIndex: (i: number) => void; onClose: () => void; onDownload: (it: LightboxItem) => void
}) {
  const it = items[index]
  const { url, failed } = useBlobUrl(it ? `/api/files/${it.id}` : null)
  const go = useCallback((d: number) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (items.length < 2) return
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) } else if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, items.length])
  if (!it) return null
  return (
    <Modal title={it.name} onClose={onClose} wide>
      <figure className="lightbox">
        <div className="lb-stage">
          {items.length > 1 && <button className="lb-nav prev" onClick={() => go(-1)} aria-label="Imagen anterior"><ChevronLeft size={20} aria-hidden="true" /></button>}
          {url ? <img src={url} alt={it.name} /> : <div className="lb-wait" role="status">{failed ? 'No se pudo cargar la imagen' : 'Cargando…'}</div>}
          {items.length > 1 && <button className="lb-nav next" onClick={() => go(1)} aria-label="Imagen siguiente"><ChevronRight size={20} aria-hidden="true" /></button>}
        </div>
        <figcaption className="row between">
          <span className="muted">{index + 1} de {items.length}</span>
          <button onClick={() => onDownload(it)}><Download size={15} aria-hidden="true" />Descargar</button>
        </figcaption>
      </figure>
    </Modal>
  )
}
