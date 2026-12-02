import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import type { Role } from '../lib/api'
import { usePageTitle } from '../lib/title'
import { ErrorText, Mark, useAction } from '../components/ui'

const POINTS: [string, string, string][] = [
  ['01', 'Rutas adaptativas', 'Cada competencia se desbloquea cuando se domina la anterior. El avance depende del dominio, no del calendario.'],
  ['02', 'Seguimiento temprano', 'Indicadores explicables de entregas, notas y asistencia para actuar antes de que un alumno se descuelgue.'],
  ['03', 'Todo el aula en un sitio', 'Tablón, tareas, calificaciones, asistencia, chat, mensajes privados y videollamada.'],
]

export default function AuthPage() {
  usePageTitle('Acceso')
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [role, setRole] = useState<Role>('STUDENT')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run } = useAction()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void run(() => (mode === 'login' ? login(email, password) : register(name, email, password, role)))
  }
  const fillDemo = (who: 'profe' | 'ana') => { setMode('login'); setEmail(`${who}@klassroom.dev`); setPassword('klassroom123') }

  return (
    <main className="auth">
      <section className="auth-hero" aria-labelledby="hero-title">
        <div className="auth-brand"><Mark />KlassRoom</div>
        <h1 id="hero-title">La clase, a la velocidad del pensamiento.</h1>
        <ol className="auth-points">
          {POINTS.map(([n, t, d]) => <li key={n}><span className="n" aria-hidden="true">{n}</span><div><strong>{t}</strong><p>{d}</p></div></li>)}
        </ol>
      </section>
      <section className="auth-panel" aria-labelledby="form-title">
        <form className="card auth-card stack" onSubmit={submit} style={{ gap: 16 }}>
          <h2 id="form-title">{mode === 'login' ? 'Acceder a tu aula' : 'Crear una cuenta'}</h2>
          <div className="segmented" role="group" aria-label="Modo de acceso">
            <button type="button" aria-pressed={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Entrar</button>
            <button type="button" aria-pressed={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Crear cuenta</button>
          </div>
          {mode === 'register' && (
            <>
              <label>Nombre completo<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} autoComplete="name" /></label>
              <div className="segmented" role="group" aria-label="Tipo de cuenta">
                <button type="button" aria-pressed={role === 'STUDENT'} className={role === 'STUDENT' ? 'on' : ''} onClick={() => setRole('STUDENT')}>Soy alumno</button>
                <button type="button" aria-pressed={role === 'TEACHER'} className={role === 'TEACHER' ? 'on' : ''} onClick={() => setRole('TEACHER')}>Soy profesor</button>
              </div>
            </>
          )}
          <label>Correo electrónico<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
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
          </div>
        </form>
      </section>
    </main>
  )
}
