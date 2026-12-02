import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type TodoItem } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePageTitle } from '../lib/title'
import { fmtDateTime } from '../lib/format'
import { PageHeader } from '../components/PageHeader'
import { Empty, Spinner } from '../components/ui'

export default function Todo() {
  usePageTitle('Pendientes')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [items, setItems] = useState<TodoItem[] | null>(null)
  useEffect(() => { api.todo().then(setItems) }, [])

  if (!items) return <Spinner />
  const week = Date.now() + 7 * 86400000
  const groups: { title: string; list: TodoItem[] }[] = teacher
    ? [{ title: 'Entregas por calificar', list: items }]
    : [
        { title: 'Atrasadas', list: items.filter(t => t.overdue) },
        { title: 'Esta semana', list: items.filter(t => !t.overdue && new Date(t.dueDate).getTime() <= week) },
        { title: 'Más adelante', list: items.filter(t => !t.overdue && new Date(t.dueDate).getTime() > week) },
      ]

  return (
    <>
      <PageHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: teacher ? 'Por calificar' : 'Pendientes' }]} eyebrow="Seguimiento" title={teacher ? 'Por calificar' : 'Pendientes'}
        description={teacher ? 'Entregas de tus alumnos esperando nota.' : 'Tareas por entregar de todos tus cursos. Las bloqueadas por la ruta de aprendizaje no aparecen.'} />
      {items.length === 0 ? <Empty>{teacher ? 'No hay entregas por calificar.' : 'No tienes tareas pendientes. ¡Buen trabajo!'}</Empty> : (
        <div className="stack" style={{ gap: 22 }}>
          {groups.filter(g => g.list.length > 0).map(g => (
            <section key={g.title} className="stack" style={{ gap: 8 }}>
              <h2 className="section-title">{g.title} · {g.list.length}</h2>
              <div className="card flush">
                {g.list.map(t => (
                  <Link key={`${t.kind}${t.assignmentId}`} to={`/courses/${t.courseId}/assignments`} className="todo-item">
                    <span className="cdot" style={{ background: t.courseColor }} />
                    <div className="grow"><div>{t.title}</div><small className="faint">{t.courseTitle}</small></div>
                    {t.kind === 'GRADE'
                      ? <span className="badge warn">{t.pendingCount} por calificar</span>
                      : <span className={`badge ${t.overdue ? 'danger' : ''}`}>{t.overdue ? 'Atrasada · ' : ''}{fmtDateTime(t.dueDate)}</span>}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
