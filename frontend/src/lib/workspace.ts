import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api, type Conversation, type Course } from './api'

/** Datos laterales del workspace: cursos, pendientes, mensajes sin leer y presencia de los contactos. */
export function useWorkspaceData() {
  const loc = useLocation()
  const [courses, setCourses] = useState<Course[]>([])
  const [loaded, setLoaded] = useState(false)
  const [todoCount, setTodoCount] = useState(0)
  const [dmUnread, setDmUnread] = useState(0)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [online, setOnline] = useState<Set<number>>(new Set())

  // Se refresca al navegar (crear/unirse/archivar, tareas entregadas…).
  useEffect(() => {
    api.courses().then(c => { setCourses(c); setLoaded(true) }).catch(() => { setCourses([]); setLoaded(true) })
    api.todo().then(t => setTodoCount(t.length)).catch(() => setTodoCount(0))
    api.dmConversations().then(setConversations).catch(() => setConversations([]))
  }, [loc.pathname])

  useEffect(() => {
    const load = () => api.dmUnread().then(r => setDmUnread(r.count)).catch(() => {})
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [loc.pathname])

  // Presencia: quién está conectado en alguno de mis cursos (se consulta cada minuto).
  useEffect(() => {
    if (courses.length === 0) return
    let cancelled = false
    const load = () => Promise.all(courses.map(c => api.online(c.id).catch(() => [] as number[]))).then(lists => {
      if (!cancelled) setOnline(new Set(lists.flat()))
    })
    load()
    const id = setInterval(load, 60000)
    return () => { cancelled = true; clearInterval(id) }
  }, [courses])

  return { courses, loaded, todoCount, dmUnread, setDmUnread, conversations, online }
}
