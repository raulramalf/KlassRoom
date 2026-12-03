import { Archive, File, FileSpreadsheet, FileText, Image as ImageIcon, Presentation, type LucideIcon } from 'lucide-react'

export const MAX_BYTES = 10 * 1024 * 1024
export const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp,.zip'
const ALLOWED = new Set(ACCEPT.split(',').map(e => e.slice(1)))

export const fmtSize = (n: number) => n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`
export const extOf = (name: string) => name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : ''

/** Comprobación previa en el navegador (el servidor valida igualmente): devuelve el motivo del rechazo o null. */
export function rejectReason(f: File): string | null {
  if (f.size === 0) return 'está vacío'
  if (f.size > MAX_BYTES) return 'supera los 10 MB'
  if (!ALLOWED.has(extOf(f.name))) return `tipo no permitido (.${extOf(f.name) || '?'})`
  return null
}

export type FileKind = 'image' | 'pdf' | 'doc' | 'sheet' | 'slides' | 'text' | 'zip' | 'other'

export function fileKind(contentType: string, name: string): FileKind {
  const e = extOf(name)
  if (contentType.startsWith('image/')) return 'image'
  if (contentType === 'application/pdf') return 'pdf'
  if (['doc', 'docx', 'odt'].includes(e)) return 'doc'
  if (['xls', 'xlsx', 'ods', 'csv'].includes(e)) return 'sheet'
  if (['ppt', 'pptx', 'odp'].includes(e)) return 'slides'
  if (e === 'txt' || contentType.startsWith('text/')) return 'text'
  if (e === 'zip') return 'zip'
  return 'other'
}

export const KIND: Record<FileKind, { label: string; Icon: LucideIcon }> = {
  image: { label: 'Imagen', Icon: ImageIcon },
  pdf: { label: 'PDF', Icon: FileText },
  doc: { label: 'Documento', Icon: FileText },
  sheet: { label: 'Hoja de cálculo', Icon: FileSpreadsheet },
  slides: { label: 'Presentación', Icon: Presentation },
  text: { label: 'Texto', Icon: FileText },
  zip: { label: 'Comprimido', Icon: Archive },
  other: { label: 'Archivo', Icon: File },
}

/** Icono con color por tipo (los colores salen de los tokens de estado, con contraste AA). */
export function FileIcon({ kind, size = 18 }: { kind: FileKind; size?: number }) {
  const { Icon } = KIND[kind]
  return <span className={`fk fk-${kind}`} aria-hidden="true"><Icon size={size} /></span>
}
