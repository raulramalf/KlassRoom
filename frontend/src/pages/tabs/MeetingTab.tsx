import { useEffect, useState } from 'react'
import { ExternalLink, Megaphone, Video } from 'lucide-react'
import { api, type Meeting } from '../../lib/api'
import { useToast } from '../../lib/toast'
import { ErrorText, Spinner, useAction } from '../../components/ui'

/** Videollamada del curso con Jitsi Meet. KlassRoom solo entrega el enlace de una sala secreta. */
export default function MeetingTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [embedded, setEmbedded] = useState(false)
  const { busy, error, run } = useAction()
  const toast = useToast()
  useEffect(() => { api.meeting(courseId).then(setMeeting) }, [courseId])

  if (!meeting) return <Spinner />
  const host = new URL(meeting.url).host
  const announce = async () => { if (await run(async () => { await api.announceMeeting(courseId); return true })) toast('Aviso enviado a tus alumnos') }

  return (
    <div className="stack" style={{ maxWidth: 860, gap: 16 }}>
      <div className="card stack">
        <div className="row"><Video size={22} /><h2 style={{ fontSize: 18 }}>Reunión del curso</h2></div>
        <p className="muted">Una sala de videollamada permanente para este curso. Solo los miembros del curso conocen su dirección.</p>
        <div className="row">
          <a className="btn primary" href={meeting.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} />Unirse en una pestaña nueva</a>
          <button onClick={() => setEmbedded(e => !e)} aria-expanded={embedded}>{embedded ? 'Cerrar vista integrada' : 'Abrir aquí'}</button>
          {teacher && <button onClick={announce} disabled={busy}><Megaphone size={15} />Avisar a la clase</button>}
        </div>
        <ErrorText error={error} />
        <p className="faint">Las llamadas usan {meeting.provider} en <strong>{host}</strong>. KlassRoom no ve ni guarda el audio ni el vídeo. Tu navegador pedirá permiso para la cámara y el micrófono.</p>
      </div>
      {embedded && <iframe className="meet-frame" title="Videollamada del curso" src={meeting.url} allow="camera; microphone; fullscreen; display-capture; autoplay" />}
    </div>
  )
}
