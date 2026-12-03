import { useState, type FormEvent } from 'react'
import { Bell, Contrast, Monitor, Moon, Sun } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { desktopNotificationsPref, setDesktopNotifications } from '../lib/prefs'
import { useTheme, type Density, type ThemeMode } from '../lib/theme'
import { setMotion, useMotion, type MotionMode } from '../lib/motion'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { PageHeader } from '../components/PageHeader'
import { Avatar, ErrorText, useAction } from '../components/ui'

const MODES: { key: ThemeMode; label: string; hint: string; icon: React.ReactNode }[] = [
  { key: 'light', label: 'Claro', hint: 'Fondo blanco', icon: <Sun size={16} /> },
  { key: 'dark', label: 'Oscuro', hint: 'Menos brillo', icon: <Moon size={16} /> },
  { key: 'contrast', label: 'Alto contraste', hint: 'Máxima legibilidad', icon: <Contrast size={16} /> },
  { key: 'system', label: 'Sistema', hint: 'Sigue tu dispositivo', icon: <Monitor size={16} /> },
]
const DENSITIES: { key: Density; label: string; hint: string }[] = [
  { key: 'comfortable', label: 'Cómoda', hint: 'Más espacio entre elementos' },
  { key: 'compact', label: 'Compacta', hint: 'Más contenido en pantalla' },
]

const MOTIONS: { key: MotionMode; label: string; hint: string }[] = [
  { key: 'full', label: 'Completo', hint: 'Profundidad, paralaje y animaciones' },
  { key: 'reduced', label: 'Reducido', hint: 'Sin movimiento ni efectos de profundidad' },
]

export default function SettingsPage() {
  usePageTitle('Ajustes')
  const { user, setSession } = useAuth()
  const { mode, setMode, density, setDensity } = useTheme()
  const { motion } = useMotion()
  const toast = useToast()
  const [name, setName] = useState(user?.name ?? '')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const profile = useAction()
  const pw = useAction()
  const [desktop, setDesktop] = useState(desktopNotificationsPref())
  const supported = typeof Notification !== 'undefined'

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    const r = await profile.run(() => api.updateProfile(name))
    if (r) { setSession(r); toast('Perfil actualizado') }
  }
  const savePassword = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await pw.run(async () => { await api.changePassword(current, next); return true })
    if (ok) { setCurrent(''); setNext(''); toast('Contraseña cambiada') }
  }
  const toggleDesktop = async () => {
    if (!supported) return
    if (!desktop) {
      const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
      if (perm !== 'granted') { toast('El navegador ha bloqueado los avisos', 'error'); return }
    }
    setDesktopNotifications(!desktop); setDesktop(!desktop)
    toast(!desktop ? 'Avisos del sistema activados' : 'Avisos del sistema desactivados')
  }

  return (
    <div className="settings">
      <PageHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Ajustes' }]} eyebrow="Cuenta" title="Ajustes" description="Tu perfil, apariencia y avisos." />

      <form className="card stack" onSubmit={saveProfile}>
        <h2>Perfil</h2>
        <div className="row"><Avatar name={user?.name ?? ''} size="lg" /><div><strong>{user?.email}</strong><div className="faint">{user?.role === 'TEACHER' ? 'Profesor' : 'Alumno'}</div></div></div>
        <label>Nombre<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} /></label>
        <ErrorText error={profile.error} />
        <div><button className="primary" disabled={profile.busy || !name.trim() || name === user?.name}>Guardar nombre</button></div>
      </form>

      <section className="card stack" aria-labelledby="apariencia">
        <h2 id="apariencia">Apariencia</h2>
        <div className="stack" style={{ gap: 6 }}>
          <span className="muted">Tema</span>
          <div className="opt-grid">
            {MODES.map(m => (
              <button key={m.key} className="opt" aria-pressed={mode === m.key} onClick={() => setMode(m.key)}>
                <span className="row" style={{ gap: 6 }}>{m.icon}{m.label}</span><small>{m.hint}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <span className="muted">Densidad</span>
          <div className="opt-grid">
            {DENSITIES.map(d => (
              <button key={d.key} className="opt" aria-pressed={density === d.key} onClick={() => setDensity(d.key)}>
                <span>{d.label}</span><small>{d.hint}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <span className="muted">Movimiento</span>
          <div className="opt-grid">
            {MOTIONS.map(m => (
              <button key={m.key} className="opt" aria-pressed={motion === m.key} onClick={() => setMotion(m.key)}>
                <span>{m.label}</span><small>{m.hint}</small>
              </button>
            ))}
          </div>
          <small className="faint">Por defecto sigue la preferencia «reducir movimiento» de tu sistema operativo.</small>
        </div>
      </section>

      <section className="card stack" aria-labelledby="avisos">
        <h2 id="avisos">Avisos</h2>
        <p className="muted">La campana de la barra superior siempre funciona. Además puedes recibir avisos del sistema cuando KlassRoom esté abierta en una pestaña.</p>
        <div><button onClick={toggleDesktop} disabled={!supported} aria-pressed={desktop}><Bell size={15} />{desktop ? 'Desactivar avisos del sistema' : 'Activar avisos del sistema'}</button></div>
        {!supported && <p className="faint">Este navegador no admite avisos del sistema.</p>}
      </section>

      <form className="card stack" onSubmit={savePassword}>
        <h2>Contraseña</h2>
        <label>Contraseña actual<input type="password" value={current} onChange={e => setCurrent(e.target.value)} required autoComplete="current-password" /></label>
        <label>Nueva contraseña (mínimo 8 caracteres)<input type="password" value={next} onChange={e => setNext(e.target.value)} required minLength={8} maxLength={100} autoComplete="new-password" /></label>
        <ErrorText error={pw.error} />
        <div><button className="primary" disabled={pw.busy || next.length < 8 || !current}>Cambiar contraseña</button></div>
        <p className="faint">Las sesiones ya abiertas en otros dispositivos siguen activas hasta que caduquen (12 horas).</p>
      </form>
    </div>
  )
}
