const date = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' })
const dateTime = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const time = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' })
const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })

export const fmtDate = (iso: string) => date.format(new Date(iso))
export const fmtDateTime = (iso: string) => dateTime.format(new Date(iso))
export const fmtTime = (iso: string) => time.format(new Date(iso))
export const isOverdue = (iso: string) => new Date(iso).getTime() < Date.now()

/** "hace 3 horas", "ayer"… */
export function timeAgo(iso: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return 'ahora'
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day')
  return fmtDate(iso)
}

/** Fecha local YYYY-MM-DD (no UTC). */
export function localKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Solo permite enlaces http(s) en href (defensa en profundidad frente a javascript:). */
export const safeHref = (url: string | null): string | undefined =>
  url && /^https?:\/\//i.test(url) ? url : undefined

export const COURSE_COLORS = ['#0F766E', '#0E7490', '#1D4ED8', '#7C3AED', '#BE185D', '#B45309', '#15803D']
