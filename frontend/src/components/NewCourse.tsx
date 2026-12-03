import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Course } from '../lib/api'
import { useAuth } from '../lib/auth'
import CourseForm from './CourseForm'
import JoinCourseModal from './JoinCourseModal'

const Ctx = createContext<(() => void) | null>(null)

/**
 * Crear curso (profesor) o unirse con código (alumno) en el sitio, desde cualquier pantalla: el "+" de la barra lateral
 * y del rail ya no navegan a Inicio. Al terminar se abre el curso y aparece en la barra lateral con su animación.
 */
export function NewCourseProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const start = useCallback(() => setOpen(true), [])
  const close = useCallback(() => setOpen(false), [])
  const done = (c: Course) => { setOpen(false); nav(`/courses/${c.id}/stream`) }
  return (
    <Ctx.Provider value={start}>
      {children}
      {open && (user?.role === 'TEACHER' ? <CourseForm onClose={close} onSaved={done} /> : <JoinCourseModal onClose={close} onJoined={done} />)}
    </Ctx.Provider>
  )
}

/** Abre el diálogo de crear curso / unirse a un curso según el rol. */
export function useNewCourse(): () => void {
  return useContext(Ctx) ?? (() => {})
}
