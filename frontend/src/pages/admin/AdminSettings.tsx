import { useEffect, useState } from 'react'
import { api, type PlatformSettings } from '../../lib/api'
import { usePageTitle } from '../../lib/title'
import { useToast } from '../../lib/toast'
import { Field, Panel } from '../../components/kit'
import { PageHeader } from '../../components/PageHeader'
import { ErrorText, Spinner, useAction } from '../../components/ui'

export default function AdminSettings() {
  usePageTitle('Ajustes de la institución')
  const toast = useToast()
  const [s, setS] = useState<PlatformSettings | null>(null)
  const [saved, setSaved] = useState<PlatformSettings | null>(null)
  const [touched, setTouched] = useState(false)
  const { busy, error, run, setError } = useAction()
  useEffect(() => { api.admin.settings().then(v => { setS(v); setSaved(v) }).catch(e => setError(e instanceof Error ? e.message : 'No se pudieron cargar los ajustes')) }, [setError])
  if (!s) return error ? <ErrorText error={error} /> : <Spinner />

  const nameErr = s.institutionName.trim() ? null : 'Escribe el nombre de la institución'
  const dom = (s.allowedEmailDomain ?? '').trim()
  const domainErr = dom && !/^@?[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(dom) ? 'Escribe un dominio válido, por ejemplo colegio.es' : null
  const dirty = JSON.stringify(s) !== JSON.stringify(saved)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true)
    if (nameErr || domainErr) return
    const r = await run(() => api.admin.saveSettings({ ...s, institutionName: s.institutionName.trim(), allowedEmailDomain: dom || null }))
    if (r) { setS(r); setSaved(r); setTouched(false); toast('Ajustes guardados') }
  }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Administración' }, { label: 'Ajustes' }]} title="Ajustes de la institución" description="Quién puede crear una cuenta y cómo se presenta la institución en la pantalla de acceso." />
      <form onSubmit={e => void submit(e)} noValidate>
        <div className="dash-grid">
          <div className="span-6"><Panel title="Identidad">
            <div className="form-grid">
              <Field label="Nombre de la institución" required error={touched ? nameErr : null} hint="Se muestra en la pantalla de acceso.">
                {p => <input {...p} value={s.institutionName} maxLength={100} onChange={e => setS({ ...s, institutionName: e.target.value })} />}
              </Field>
            </div>
          </Panel></div>
          <div className="span-6"><Panel title="Registro de cuentas">
            <div className="form-grid">
              <label className="check-row"><input type="checkbox" checked={s.allowRegistration} onChange={e => setS({ ...s, allowRegistration: e.target.checked })} />
                <span>Permitir el registro público<small>Si lo desactivas, solo la administración puede crear cuentas.</small></span></label>
              <label className="check-row"><input type="checkbox" checked={s.allowTeacherSignup} disabled={!s.allowRegistration} onChange={e => setS({ ...s, allowTeacherSignup: e.target.checked })} />
                <span>Permitir que cualquiera se registre como profesor<small>Si lo desactivas, las cuentas de profesor las crea la administración.</small></span></label>
              <Field label="Limitar el registro a un dominio de correo" error={touched ? domainErr : null} hint="Déjalo vacío para aceptar cualquier correo. No afecta a las cuentas que crea la administración.">
                {p => <input {...p} placeholder="colegio.es" value={s.allowedEmailDomain ?? ''} disabled={!s.allowRegistration} maxLength={120} onChange={e => setS({ ...s, allowedEmailDomain: e.target.value })} />}
              </Field>
            </div>
          </Panel></div>
        </div>
        <ErrorText error={error} />
        <div className="row" style={{ justifyContent: 'flex-end', gap: 'var(--sp-sm)', marginTop: 'var(--sp-lg)' }}>
          <button type="button" disabled={!dirty || busy} onClick={() => { setS(saved); setTouched(false) }}>Descartar cambios</button>
          <button className="primary" type="submit" disabled={!dirty || busy}>{busy ? 'Guardando…' : 'Guardar ajustes'}</button>
        </div>
      </form>
    </>
  )
}
