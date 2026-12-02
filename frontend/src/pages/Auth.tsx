import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import type { Role } from '../lib/api'
import { ErrorText, useAction } from '../components/ui'

export default function AuthPage() {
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
    <div className="auth">
      <section className="auth-hero">
        <span className="badge brand" style={{ width: 'fit-content' }}>LMS de nueva generación</span>
        <h1 className="display">La clase, a la <span className="accent">velocidad</span> del pensamiento.</h1>
        <p className="muted" style={{ maxWidth: 460, fontSize: 16 }}>
          Rutas de aprendizaje adaptativas, analíticas que detectan a tiempo a quien necesita ayuda y chat en tiempo real. Sin fricción.
        </p>
      </section>
      <section className="auth-panel">
        <form className="card auth-card stack" onSubmit={submit}>
          <div className="segmented" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Entrar</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Crear cuenta</button>
          </div>
          {mode === 'register' && (
            <>
              <label>Nombre<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} autoComplete="name" /></label>
              <div className="segmented">
                <button type="button" className={role === 'STUDENT' ? 'on' : ''} onClick={() => setRole('STUDENT')}>Soy alumno</button>
                <button type="button" className={role === 'TEACHER' ? 'on' : ''} onClick={() => setRole('TEACHER')}>Soy profesor</button>
              </div>
            </>
          )}
          <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
          <label>Contraseña
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          </label>
          <ErrorText error={error} />
          <button className="primary lg" disabled={busy}>{mode === 'login' ? 'Entrar' : 'Crear cuenta'}</button>
          <div className="demo">
            Datos de demo (backend en modo dev):{' '}
            <button type="button" className="ghost small" onClick={() => fillDemo('profe')}>Profesor</button>
            <button type="button" className="ghost small" onClick={() => fillDemo('ana')}>Alumna</button>
          </div>
        </form>
      </section>
    </div>
  )
}
