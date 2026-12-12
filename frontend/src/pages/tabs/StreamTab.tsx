import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ExternalLink, Link2, Megaphone, Paperclip, Trash2, X } from 'lucide-react'
import { api, type Attachment, type Post, type PostType } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { safeHref, timeAgo } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { useConfirm } from '../../lib/confirm'
import { AttachmentList, FilePicker } from '../../components/Attachments'
import { Avatar, Empty, ErrorText, Spinner, useAction } from '../../components/ui'

export default function StreamTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const load = useCallback(() => { api.stream(courseId).then(setPosts) }, [courseId])
  useEffect(load, [load])

  return (
    <div className="stack" style={{ gap: 16, maxWidth: 780 }}>
      {teacher && <Composer courseId={courseId} onPublished={load} />}
      {posts === null ? <Spinner /> : posts.length === 0
        ? <Empty>{teacher ? 'Publica el primer anuncio o material para tus alumnos.' : 'Aún no hay publicaciones.'}</Empty>
        : posts.map(p => <PostCard key={p.id} post={p} teacher={teacher} onChange={load} />)}
    </div>
  )
}

function Composer({ courseId, onPublished }: { courseId: number; onPublished: () => void }) {
  const [type, setType] = useState<PostType>('ANNOUNCEMENT')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [link, setLink] = useState('')
  const [files, setFiles] = useState<Attachment[]>([])
  const { busy, error, run } = useAction()
  const toast = useToast()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => api.publish(courseId, { type, title, content, linkUrl: link, attachmentIds: files.map(f => f.id) }))) {
      setTitle(''); setContent(''); setLink(''); setFiles([]); toast('Publicado. Tus alumnos recibirán una notificación.'); onPublished()
    }
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <div className="segmented" style={{ width: 'fit-content' }}>
        <button type="button" className={type === 'ANNOUNCEMENT' ? 'on' : ''} onClick={() => setType('ANNOUNCEMENT')}><Megaphone size={14} />Anuncio</button>
        <button type="button" className={type === 'MATERIAL' ? 'on' : ''} onClick={() => setType('MATERIAL')}><Paperclip size={14} />Material</button>
      </div>
      {type === 'MATERIAL' && <label>Título<input value={title} onChange={e => setTitle(e.target.value)} maxLength={150} placeholder="Apuntes del tema 3" /></label>}
      <label>{type === 'MATERIAL' ? 'Descripción' : 'Comparte algo con tu clase'}<textarea value={content} onChange={e => setContent(e.target.value)} required maxLength={4000} /></label>
      <label>Enlace (opcional)<input type="url" value={link} onChange={e => setLink(e.target.value)} maxLength={500} placeholder="https://…" /></label>
      <FilePicker courseId={courseId} value={files} onChange={setFiles} />
      <div className="row between"><ErrorText error={error} /><button className="primary" disabled={busy || !content.trim()}>Publicar</button></div>
    </form>
  )
}

function PostCard({ post: p, teacher, onChange }: { post: Post; teacher: boolean; onChange: () => void }) {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const { busy, error, run } = useAction()
  const toast = useToast()
  const confirm = useConfirm()
  const href = safeHref(p.linkUrl)

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => api.comment(p.id, text))) { setText(''); onChange() }
  }
  const del = async () => {
    if (!(await confirm({ title: 'Eliminar publicación', danger: true, confirmLabel: 'Eliminar', message: '¿Eliminar esta publicación y sus comentarios? No se puede deshacer.' }))) return
    await api.deletePost(p.id); toast('Publicación eliminada'); onChange()
  }

  return (
    <article className={`card post${p.type === 'MATERIAL' ? ' material' : ''}`}>
      <div className="post-head">
        <Avatar name={p.authorName} userId={p.authorId} size="lg" />
        <div className="who grow"><strong>{p.authorName}</strong><div className="faint" style={{ fontSize: 12 }}>{timeAgo(p.createdAt)}</div></div>
        <span className={`badge ${p.type === 'MATERIAL' ? 'brand' : ''}`}>{p.type === 'MATERIAL' ? 'Material' : 'Anuncio'}</span>
        {teacher && <button className="ghost icon small danger" onClick={del} aria-label="Eliminar publicación"><Trash2 size={15} /></button>}
      </div>
      {p.title && <h2 style={{ fontSize: 17 }}>{p.title}</h2>}
      <p className="post-body">{p.content}</p>
      <AttachmentList items={p.attachments} />
      {href && <a className="material-link" href={href} target="_blank" rel="noopener noreferrer"><Link2 size={16} /><span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.linkUrl}</span><ExternalLink size={14} /></a>}

      <div className="comments">
        {p.comments.map(c => (
          <div key={c.id} className="comment">
            <Avatar name={c.authorName} userId={c.authorId} size="sm" />
            <div className="bubble"><strong style={{ fontWeight: 500 }}>{c.authorName}</strong><small>{timeAgo(c.createdAt)}</small><div className="post-body">{c.content}</div></div>
            {(teacher || c.authorId === user?.id) && <button className="ghost icon small" aria-label="Eliminar comentario" onClick={async () => { await api.deleteComment(c.id); onChange() }}><X size={14} /></button>}
          </div>
        ))}
        <form className="row nowrap" onSubmit={send}>
          {user && <Avatar name={user.name} userId={user.id} size="sm" />}
          <input value={text} onChange={e => setText(e.target.value)} placeholder="Añade un comentario…" maxLength={1000} aria-label="Comentario" />
          <button disabled={busy || !text.trim()}>Enviar</button>
        </form>
        <ErrorText error={error} />
      </div>
    </article>
  )
}
