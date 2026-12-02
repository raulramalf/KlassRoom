import { Link } from 'react-router-dom'
import type { Course } from '../lib/api'

export default function CourseCard({ course: c }: { course: Course }) {
  return (
    <div className="card course-card" style={{ ['--course' as string]: c.color }}>
      <Link to={`/courses/${c.id}/stream`} className="cc-head" style={{ display: 'block' }}>
        <h2>{c.title}</h2>
        <small>{c.section || c.teacherName}</small>
      </Link>
      <div className="cc-body">
        <p className="muted" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.description || 'Sin descripción'}</p>
        <div className="row between faint"><span>{c.section ? c.teacherName : ''}</span><span>{c.studentCount} {c.studentCount === 1 ? 'alumno' : 'alumnos'}</span></div>
        <div className="row">
          <Link className="btn small" to={`/courses/${c.id}/stream`}>Tablón</Link>
          <Link className="btn small" to={`/courses/${c.id}/assignments`}>Trabajo</Link>
          <Link className="btn small" to={`/courses/${c.id}/chat`}>Chat</Link>
          {c.joinCode && <span className="badge mono" style={{ marginLeft: 'auto' }} title="Código para unirse">{c.joinCode}</span>}
        </div>
      </div>
    </div>
  )
}
