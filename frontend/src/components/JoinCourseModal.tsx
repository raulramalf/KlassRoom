import { useState, type FormEvent } from 'react'
import { api, type Course } from '../lib/api'
import { useToast } from '../lib/toast'
import { ErrorText, Modal, useAction } from './ui'

/** Unirse a un curso con el código que da el profesor. */
export default function JoinCourseModal({ onClose, onJoined }: { onClose: () => void; onJoined: (c: Course) => void }) {
  const [code, setCode] = useState('')
  const { busy, error, run } = useAction()
  const toast = useToast()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const c = await run(() => api.joinCourse(code))
    if (c) { toast(`Te has unido a ${c.title}`); onJoined(c) }
  }
  return (
    <Modal title="Unirse a un curso" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted">Pide a tu profesor el código del curso (6 caracteres).</p>
        <label>Código del curso<input value={code} onChange={e => setCode(e.target.value.toUpperCase())} required maxLength={12} autoFocus placeholder="MATH3A" className="mono" /></label>
        <ErrorText error={error} />
        <div className="row between"><span /><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy}>Unirme</button></div></div>
      </form>
    </Modal>
  )
}
