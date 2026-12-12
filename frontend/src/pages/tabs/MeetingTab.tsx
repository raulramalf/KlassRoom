import { useEffect, useState, type FormEvent } from 'react'
import { ExternalLink, Megaphone, Trash2, Video } from 'lucide-react'
import { api, type Meeting } from '../../lib/api'
import { useToast } from '../../lib/toast'
import { useConfirm } from '../../lib/confirm'
import { Empty, ErrorText, Spinner, useAction } from '../../components/ui'

/** Videollamada del curso con Google Meet. KlassRoom guarda el enlace; el vídeo lo gestiona Google. */
export default function MeetingTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [link, setLink] = useState('')
  const save = useAction()
  const other = useAction()
  const toast = useToast()
  const confirm = useConfirm()
  useEffect(() => { api.meeting(courseId).then(setMeeting) }, [courseId])

  if (!meeting) return <Spinner />
  const onSave = async (e: FormEvent) => {
    e.preventDefault()
    const m = await save.run(() => api.setMeeting(courseId, link))
    if (m) { setMeeting(m); setLink(''); toast('Enlace de Google Meet guardado') }
  }
  const onClear = async () => {
    if (!(await confirm({ title: 'Quitar el enlace', danger: true, confirmLabel: 'Quitar', message: '¿Quitar el enlace de Google Meet de este curso?' }))) return
    const m = await other.run(() => api.clearMeeting(courseId))
    if (m) { setMeeting(m); toast('Enlace eliminado') }
  }
  const onAnnounce = async () => { if (await other.run(async () => { await api.announceMeeting(courseId); return true })) toast('Aviso enviado a tus alumnos') }

  const open = meeting.url && (
    <a className="btn primary lg" href={meeting.url} target="_blank" rel="noopener noreferrer"><Video size={17} aria-hidden="true" />{teacher ? 'Abrir la reunión' : 'Unirse con Google Meet'}<ExternalLink size={14} aria-hidden="true" /></a>
  )

  return (
    <div className="stack" style={{ maxWidth: 820, gap: 16 }}>
      <section className="card stack" aria-labelledby="meet-h" style={{ gap: 16 }}>
        <div>
          <p className="eyebrow">Videollamada</p>
          <h2 id="meet-h" style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>Google Meet</h2>
        </div>

        {teacher ? (
          <>
            <ol className="steps">
              <li>
                <div><strong>Crea la reunión en Google Meet</strong><p className="muted">Se abre en otra pestaña. Inicia una reunión y copia su enlace (https://meet.google.com/abc-defg-hij).</p></div>
                <a className="btn" href={meeting.createUrl} target="_blank" rel="noopener noreferrer">Abrir Google Meet<ExternalLink size={14} aria-hidden="true" /></a>
              </li>
              <li>
                <form className="stack" onSubmit={onSave} style={{ gap: 8 }}>
                  <label htmlFor="meet-url"><strong style={{ fontSize: 14, textTransform: 'none', letterSpacing: 0, color: 'var(--text)' }}>Pega aquí el enlace de la reunión</strong></label>
                  <div className="row nowrap">
                    <input id="meet-url" value={link} onChange={e => setLink(e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" maxLength={200} inputMode="url" autoComplete="off" />
                    <button className="primary" disabled={save.busy || !link.trim()}>Guardar enlace</button>
                  </div>
                  <ErrorText error={save.error} />
                </form>
              </li>
              <li>
                <div><strong>Avisa a tu clase</strong><p className="muted">Cada alumno recibe una notificación con el acceso a la reunión.</p></div>
                <button onClick={onAnnounce} disabled={other.busy || !meeting.url}><Megaphone size={15} aria-hidden="true" />Avisar a la clase</button>
              </li>
            </ol>
            <ErrorText error={other.error} />
            {meeting.url && (
              <div className="meet-current">
                <div style={{ minWidth: 0 }}><span className="eyebrow">Enlace guardado</span><div className="mono" style={{ overflowWrap: 'anywhere' }}>{meeting.url}</div></div>
                <div className="row">{open}<button onClick={onClear} disabled={other.busy}><Trash2 size={15} aria-hidden="true" />Quitar enlace</button></div>
              </div>
            )}
          </>
        ) : meeting.url ? (
          <div className="meet-current">
            <div><strong>La reunión de este curso está lista.</strong><p className="muted">Se abre en una pestaña nueva de Google Meet.</p></div>
            {open}
          </div>
        ) : (
          <Empty icon={<Video size={22} />}>Tu profesor todavía no ha configurado la reunión de este curso.</Empty>
        )}

        <p className="faint">Google Meet no permite abrirse dentro de otras páginas, por eso se abre en otra pestaña. Hace falta una cuenta de Google y, según la configuración de la reunión, que el profesor te admita. KlassRoom no ve ni guarda el audio ni el vídeo.</p>
      </section>
    </div>
  )
}
