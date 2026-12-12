import { useEffect, useState } from 'react'
import type { Role } from './api'

export const ROLE_LABEL: Record<Role, string> = { STUDENT: 'Alumno', TEACHER: 'Profesor', ADMIN: 'Administrador' }
export const ROLE_TONE: Record<Role, 'neutral' | 'info' | 'brand'> = { STUDENT: 'neutral', TEACHER: 'info', ADMIN: 'brand' }

export const ACTION_LABEL: Record<string, string> = {
  USER_CREATED: 'Creó una cuenta', USER_ROLE_CHANGED: 'Cambió un rol', USER_ACTIVATED: 'Activó una cuenta', USER_DEACTIVATED: 'Desactivó una cuenta',
  BULK_ACTIVATED: 'Activó varias cuentas', BULK_DEACTIVATED: 'Desactivó varias cuentas', COURSE_ARCHIVED: 'Archivó una clase',
  COURSE_RESTORED: 'Restauró una clase', SETTINGS_UPDATED: 'Actualizó los ajustes',
}

/** Valor que se actualiza tras una pausa: para no lanzar una petición por cada pulsación al buscar. */
export function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value)
  useEffect(() => { const t = window.setTimeout(() => setV(value), ms); return () => window.clearTimeout(t) }, [value, ms])
  return v
}
