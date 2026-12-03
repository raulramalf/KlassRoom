import type { CSSProperties, ReactNode } from 'react'
import { useBlobUrl } from '../lib/blob'

/**
 * Portada de un curso: la imagen subida por el profesor o, si no hay, un degradado con su color.
 * Es decorativa (el nombre del curso siempre aparece como texto al lado).
 */
export default function CourseCover({ courseId, version, color, className = '', children }: {
  courseId: number | string; version?: number | null; color: string; className?: string; children?: ReactNode
}) {
  const path = typeof courseId === 'number' && version ? `/api/courses/${courseId}/cover?v=${version}` : null
  const { url, ref } = useBlobUrl(path, true)
  const style = { ['--course' as string]: color, ...(url ? { backgroundImage: `url(${url})` } : {}) } as CSSProperties
  return <div ref={ref} className={`cover ${url ? 'has-img' : ''} ${className}`} style={style} aria-hidden={children ? undefined : true}>{children}</div>
}
