import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { api, type Institution, type Role } from '../lib/api'
import { usePageTitle } from '../lib/title'
import { ErrorText, Mark, useAction } from '../components/ui'

const POINTS: [string, string, string][] = [
  ['1', 'Cursos como canales', 'Cada curso es un espacio con su tablón, tareas, chat y ruta de aprendizaje.'],
  ['2', 'Progreso siempre visible', 'Notas, asistencia y próximas entregas en una sola pantalla.'],
  ['3', 'Comunidad en tiempo real', 'Chat, mensajes directos y reuniones con Google Meet.'],
]

export default function AuthPage() {
  usePageTitle('Acceso')
  const { login, register } = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<'login' | 'register'>(params.get('modo') === 'registro' ? 'register' : 'login')
  const [role, setRole] = useState<Role>('STUDENT')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run } = useAction()
  // Ajustes de la institución (nombre, si el registro está abierto…). Si no se pueden leer, se asume lo permisivo: el servidor decide igualmente.
  const [inst, setInst] = useState<Institution | null>(null)
  useEffect(() => { api.institution().then(setInst).catch(() => {}) }, [])
  const closed = inst?.registrationOpen === false
  const teacherBlocked = inst?.teacherSignup === false
  useEffect(() => { if (closed) setMode('login') }, [closed])
  useEffect(() => { if (teacherBlocked) setRole('STUDENT') }, [teacherBlocked])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void run(() => (mode === 'login' ? login(email, password) : register(name, email, password, role)))
  }
  const fillDemo = (who: 'profe' | 'ana' | 'admin') => { setMode('login'); setEmail(`${who}@klassroom.dev`); setPassword('klassroom123') }

  return (
    <main className="auth">
      <section className="auth-hero" aria-labelledby="hero-title">
        <Link to="/" className="auth-brand"><Mark />{inst?.name || 'KlassRoom'}</Link>
        <h1 id="hero-title">Aprende en equipo, no a solas</h1>
        <ol className="auth-points">
          {POINTS.map(([n, t, d]) => <li key={n}><span className="n" aria-hidden="true">{n}</span><div><strong>{t}</strong><p>{d}</p></div></li>)}
        </ol>
      </section>
      <section className="auth-panel" aria-labelledby="form-title">
        <form className="card auth-card stack" onSubmit={submit} style={{ gap: 16 }}>
          <Link to="/" className="muted row" style={{ gap: 4, fontSize: 13 }}><ArrowLeft size={14} aria-hidden="true" />Volver a la página principal</Link>
          <h2 id="form-title">{mode === 'login' ? 'Accede a tu espacio' : 'Crea tu cuenta'}</h2>
          {closed ? <p className="faint" role="note">El registro público está cerrado. Pide tu cuenta a la administración de {inst?.name || 'tu institución'}.</p> : (
            <div className="segmented" role="group" aria-label="Modo de acceso">
              <button type="button" aria-pressed={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Entrar</button>
              <button type="button" aria-pressed={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Crear cuenta</button>
            </div>
          )}
          {mode === 'register' && (
            <>
              <label>Nombre completo<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} autoComplete="name" /></label>
              <div className="segmented" role="group" aria-label="Tipo de cuenta">
                <button type="button" aria-pressed={role === 'STUDENT'} className={role === 'STUDENT' ? 'on' : ''} onClick={() => setRole('STUDENT')}>Soy alumno</button>
                <button type="button" aria-pressed={role === 'TEACHER'} className={role === 'TEACHER' ? 'on' : ''} disabled={teacherBlocked} onClick={() => setRole('TEACHER')}>Soy profesor</button>
              </div>
              {teacherBlocked && <p className="faint">Las cuentas de profesor las crea la administración.</p>}
            </>
          )}
          <label>Correo electrónico<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" aria-describedby={mode === 'register' && inst?.emailDomain ? 'dom-hint' : undefined} /></label>
          {mode === 'register' && inst?.emailDomain && <p id="dom-hint" className="faint">Solo se admiten correos @{inst.emailDomain}.</p>}
          <label>Contraseña
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} aria-describedby={mode === 'register' ? 'pw-hint' : undefined} />
          </label>
          {mode === 'register' && <p id="pw-hint" className="faint">Mínimo 8 caracteres.</p>}
          <ErrorText error={error} />
          <button className="primary lg" disabled={busy}>{mode === 'login' ? 'Entrar' : 'Crear cuenta'}</button>
          <div className="demo">
            Datos de demostración (backend en modo dev):{' '}
            <button type="button" className="ghost small" onClick={() => fillDemo('profe')}>Profesor</button>
            <button type="button" className="ghost small" onClick={() => fillDemo('ana')}>Alumna</button>
            <button type="button" className="ghost small" onClick={() => fillDemo('admin')}>Administración</button>
          </div>
        </form>
      </section>
    </main>
  )
}
