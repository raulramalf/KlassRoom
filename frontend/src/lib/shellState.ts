import { useCallback, useEffect, useState } from 'react'

const WIDTH_KEY = 'klassroom.sidebarWidth'
const COLLAPSED_KEY = 'klassroom.sidebarCollapsed'
const SECTIONS_KEY = 'klassroom.sidebarSections'
export const SIDEBAR_MIN = 200
export const SIDEBAR_MAX = 360
export const SIDEBAR_DEFAULT = 260

const read = (k: string): string | null => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sin storage */ } }
const clamp = (n: number) => Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(n)))

/** Ancho (200–360 px) y colapso de la barra lateral, recordados entre sesiones. */
export function useSidebarState() {
  const [width, setWidthState] = useState(() => clamp(Number(read(WIDTH_KEY)) || SIDEBAR_DEFAULT))
  const [collapsed, setCollapsed] = useState(() => read(COLLAPSED_KEY) === '1')
  useEffect(() => { write(WIDTH_KEY, String(width)) }, [width])
  useEffect(() => { write(COLLAPSED_KEY, collapsed ? '1' : '0') }, [collapsed])
  const setWidth = useCallback((n: number) => setWidthState(clamp(n)), [])
  const toggle = useCallback(() => setCollapsed(c => !c), [])
  return { width, setWidth, collapsed, toggle }
}

/** Secciones plegables de la barra lateral (se recuerda cuáles están cerradas). */
export function useSectionOpen(id: string, initial = true): [boolean, () => void] {
  const [open, setOpen] = useState(() => {
    try { const all = JSON.parse(read(SECTIONS_KEY) ?? '{}') as Record<string, boolean>; return all[id] ?? initial } catch { return initial }
  })
  const toggle = useCallback(() => setOpen(o => {
    const next = !o
    try { const all = JSON.parse(read(SECTIONS_KEY) ?? '{}') as Record<string, boolean>; all[id] = next; write(SECTIONS_KEY, JSON.stringify(all)) } catch { /* sin storage */ }
    return next
  }), [id])
  return [open, toggle]
}

/** Último curso visitado (para "Ir a mi último curso"). */
export const lastCourse = {
  get: (): number | null => { const n = Number(read('klassroom.lastCourse')); return n > 0 ? n : null },
  set: (id: number) => write('klassroom.lastCourse', String(id)),
}
