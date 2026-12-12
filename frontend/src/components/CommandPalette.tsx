import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Course, type SearchResult } from '../lib/api'
import { useAuth } from '../lib/auth'

interface Cmd { id: string; label: string; hint?: string; run: () => void }

/** Paleta de comandos estilo Raycast/Linear: Ctrl/Cmd + K. */
export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState(0)
  const [courses, setCourses] = useState<Course[]>([])
  const [remote, setRemote] = useState<SearchResult[]>([])
  const nav = useNavigate()
  const { logout, user } = useAuth()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => !o) }
      else if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (open) { setQuery(''); setRemote([]); setSel(0); api.courses().then(setCourses).catch(() => setCourses([])); setTimeout(() => input.current?.focus(), 0) }
  }, [open])

  const commands = useMemo<Cmd[]>(() => [
    { id: 'home', label: 'Ir al Panel', hint: 'Navegar', run: () => nav('/') },
    ...(user?.role === 'ADMIN' ? [
      { id: 'au', label: 'Ir a Usuarios', hint: 'Administración', run: () => nav('/admin/users') },
      { id: 'ac', label: 'Ir a Clases (administración)', hint: 'Administración', run: () => nav('/admin/courses') },
      { id: 'aa', label: 'Ir al Registro de actividad', hint: 'Administración', run: () => nav('/admin/audit') },
      { id: 'as', label: 'Ir a Ajustes de la institución', hint: 'Administración', run: () => nav('/admin/settings') },
    ] : []),
    { id: 'classes', label: 'Ir a Mis clases', hint: 'Navegar', run: () => nav('/classes') },
    { id: 'cal', label: 'Ir al Calendario', hint: 'Navegar', run: () => nav('/calendar') },
    { id: 'asg', label: 'Ir a Tareas', hint: 'Navegar', run: () => nav('/assignments') },
    { id: 'grd', label: 'Ir a Calificaciones', hint: 'Navegar', run: () => nav('/grades') },
    { id: 'ann', label: 'Ir a Anuncios', hint: 'Navegar', run: () => nav('/announcements') },
    { id: 'res', label: 'Ir a Recursos', hint: 'Navegar', run: () => nav('/resources') },
    { id: 'ntf', label: 'Ir a Notificaciones', hint: 'Navegar', run: () => nav('/notifications') },
    ...courses.flatMap(c => [
      { id: `c${c.id}`, label: c.title, hint: 'Curso', run: () => nav(`/courses/${c.id}/stream`) },
      { id: `c${c.id}a`, label: `${c.title} · Trabajo de clase`, hint: 'Curso', run: () => nav(`/courses/${c.id}/assignments`) },
      { id: `c${c.id}g`, label: `${c.title} · Calificaciones`, hint: 'Curso', run: () => nav(`/courses/${c.id}/grades`) },
      { id: `c${c.id}c`, label: `${c.title} · Chat`, hint: 'Curso', run: () => nav(`/courses/${c.id}/chat`) },
    ]),
    { id: 'msg', label: 'Ir a Mensajes', hint: 'Navegar', run: () => nav('/messages') },
    { id: 'set', label: 'Ir a Ajustes', hint: 'Navegar', run: () => nav('/settings') },
    { id: 'out', label: 'Cerrar sesión', hint: 'Cuenta', run: logout },
  ], [courses, nav, logout])

  const TYPE_LABEL = { COURSE: 'Curso', POST: 'Publicación', ASSIGNMENT: 'Tarea', PERSON: 'Persona' } as const
  const found: Cmd[] = remote.map((r, i) => ({ id: `r${i}`, label: r.title, hint: `${TYPE_LABEL[r.type]} · ${r.subtitle}`, run: () => nav(r.link) }))
  const filtered = [...commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase())), ...found]
  useEffect(() => setSel(0), [query])

  // Búsqueda en el servidor (cursos, publicaciones, tareas y personas) con retardo para no saturar.
  useEffect(() => {
    if (!open || query.trim().length < 2) { setRemote([]); return }
    const id = setTimeout(() => { api.search(query.trim()).then(setRemote).catch(() => setRemote([])) }, 250)
    return () => clearTimeout(id)
  }, [query, open])

  if (!open) return null
  const exec = (c?: Cmd) => { if (c) { setOpen(false); c.run() } }

  return (
    <div className="overlay" style={{ zIndex: 60 }} onMouseDown={() => setOpen(false)}>
      <div className="palette" role="dialog" aria-label="Paleta de comandos" onMouseDown={e => e.stopPropagation()}>
        <input
          ref={input} value={query} placeholder="Busca un curso o una acción…" aria-label="Buscar comando"
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, filtered.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)) }
            else if (e.key === 'Enter') exec(filtered[sel])
          }}
        />
        <ul>
          {filtered.map((c, i) => (
            <li key={c.id} className={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onClick={() => exec(c)}>
              <span>{c.label}</span><span className="faint">{c.hint}</span>
            </li>
          ))}
          {filtered.length === 0 && <li className="faint">Sin resultados</li>}
        </ul>
        <div className="hint"><span><kbd>↑</kbd> <kbd>↓</kbd> navegar</span><span><kbd>↵</kbd> abrir</span><span><kbd>esc</kbd> cerrar</span></div>
      </div>
    </div>
  )
}
