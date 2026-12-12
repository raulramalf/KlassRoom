import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Megaphone, MessageSquare, Paperclip, Plus } from 'lucide-react'
import { api, type Course, type Post, type PostType } from '../lib/api'
import { useAuth } from '../lib/auth'
import { safeHref, timeAgo } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { AttachmentList } from '../components/Attachments'
import { FilterPills } from '../components/kit'
import { PageHeader } from '../components/PageHeader'
import { Avatar, Empty, ErrorText, Modal, Spinner, useAction } from '../components/ui'

interface Entry { course: Course; post: Post }

function PublishModal({ courses, onClose, onDone }: { courses: Course[]; onClose: () => void; onDone: () => void }) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? 0)
  const [type, setType] = useState<PostType>('ANNOUNCEMENT')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const { busy, error, run } = useAction()
  const toast = useToast()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => api.publish(courseId, { type, title, content, linkUrl: '' }))) { toast('Publicado. Tus alumnos recibirán una notificación.'); onDone(); onClose() }
  }
  return (
    <Modal title="Publicar anuncio" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label>Clase<select value={courseId} onChange={e => setCourseId(Number(e.target.value))}>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
        <div className="segmented" style={{ width: 'fit-content' }}>
          <button type="button" className={type === 'ANNOUNCEMENT' ? 'on' : ''} onClick={() => setType('ANNOUNCEMENT')}><Megaphone size={14} aria-hidden="true" />Anuncio</button>
          <button type="button" className={type === 'MATERIAL' ? 'on' : ''} onClick={() => setType('MATERIAL')}><Paperclip size={14} aria-hidden="true" />Material</button>
        </div>
        {type === 'MATERIAL' && <label>Título<input value={title} onChange={e => setTitle(e.target.value)} maxLength={150} placeholder="Apuntes del tema 3" /></label>}
        <label>Mensaje<textarea value={content} onChange={e => setContent(e.target.value)} required maxLength={4000} autoFocus /></label>
        <ErrorText error={error} />
        <div className="row between"><span className="faint" style={{ fontSize: 12.5 }}>Para adjuntar archivos, publica desde el tablón de la clase.</span><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy || !content.trim()}>Publicar</button></div></div>
      </form>
    </Modal>
  )
}

/** Anuncios: las publicaciones del tablón de todas tus clases en una sola cronología. */
export default function AnnouncementsPage() {
  usePageTitle('Anuncios')
  const { user } = useAuth()
  const teacher = user?.role === 'TEACHER'
  const [courses, setCourses] = useState<Course[]>([])
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [cls, setCls] = useState<number | 'all'>('all')
  const [type, setType] = useState<'all' | PostType>('all')
  const [publishing, setPublishing] = useState(false)

  const load = useCallback(async () => {
    const cs = await api.courses().catch(() => [] as Course[])
    setCourses(cs)
    const lists = await Promise.all(cs.map(c => api.stream(c.id).then(ps => ps.map((post): Entry => ({ course: c, post }))).catch(() => [] as Entry[])))
    setEntries(lists.flat().sort((a, b) => b.post.createdAt.localeCompare(a.post.createdAt)))
  }, [])
  useEffect(() => { void load() }, [load])

  const shown = useMemo(() => (entries ?? []).filter(e => (cls === 'all' || e.course.id === cls) && (type === 'all' || e.post.type === type)), [entries, cls, type])

  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Anuncios' }]} title="Anuncios" description="Novedades y materiales publicados en todas tus clases."
        actions={teacher && courses.length > 0 ? <button className="primary" onClick={() => setPublishing(true)}><Plus size={16} aria-hidden="true" />Publicar anuncio</button> : undefined} />
      <div className="toolbar">
        <FilterPills label="Tipo de publicación" value={type} onChange={setType} options={[{ key: 'all', label: 'Todo' }, { key: 'ANNOUNCEMENT', label: 'Anuncios' }, { key: 'MATERIAL', label: 'Materiales' }]} />
        <span className="grow" />
        <label className="sort-field"><span className="muted">Clase</span>
          <select value={cls} onChange={e => setCls(e.target.value === 'all' ? 'all' : Number(e.target.value))}><option value="all">Todas</option>{courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        </label>
      </div>

      {entries === null ? <Spinner /> : shown.length === 0 ? (
        <Empty icon={<Megaphone size={22} />}><strong>No hay publicaciones</strong><span>{teacher ? 'Publica un anuncio para tus alumnos.' : 'Cuando tus profesores publiquen, lo verás aquí.'}</span></Empty>
      ) : (
        <div className="stack" style={{ gap: 14, maxWidth: 860 }}>
          {shown.map(({ course, post: p }) => {
            const href = safeHref(p.linkUrl)
            return (
              <article key={`${course.id}-${p.id}`} className="card post-card">
                <header className="post-head">
                  <Avatar name={p.authorName} userId={p.authorId} size="lg" />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <strong>{p.authorName}</strong>
                    <div className="faint" style={{ fontSize: 12.5 }}><Link to={`/courses/${course.id}/stream`} className="class-chip"><span className="cdot" style={{ background: course.color }} aria-hidden="true" />{course.title}</Link> · {timeAgo(p.createdAt)}</div>
                  </div>
                  <span className={`badge ${p.type === 'MATERIAL' ? 'info' : 'brand'}`}>{p.type === 'MATERIAL' ? 'Material' : 'Anuncio'}</span>
                </header>
                {p.title && <h3>{p.title}</h3>}
                <p className="post-body">{p.content}</p>
                {href && <a className="material-link" href={href} target="_blank" rel="noopener noreferrer">{href}</a>}
                <AttachmentList items={p.attachments} />
                <footer className="post-foot"><span className="row" style={{ gap: 6 }}><MessageSquare size={14} aria-hidden="true" />{p.comments.length} {p.comments.length === 1 ? 'comentario' : 'comentarios'}</span><Link to={`/courses/${course.id}/stream`}>Ver en la clase</Link></footer>
              </article>
            )
          })}
        </div>
      )}
      {publishing && <PublishModal courses={courses} onClose={() => setPublishing(false)} onDone={() => void load()} />}
    </>
  )
}
