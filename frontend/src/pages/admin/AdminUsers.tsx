import { useCallback, useEffect, useRef, useState } from 'react'
import { Ban, GraduationCap, Plus, Search, ShieldCheck, UserCheck, UserRound } from 'lucide-react'
import { api, type AdminUser, type PageDto, type Role } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { ROLE_LABEL, ROLE_TONE, useDebounced } from '../../lib/admin'
import { useConfirm } from '../../lib/confirm'
import { timeAgo } from '../../lib/format'
import { usePageTitle } from '../../lib/title'
import { useToast } from '../../lib/toast'
import { RowMenu, Pager, SortTh, type Dir, type MenuAction } from '../../components/dt'
import { FilterPills, Field, Panel, StatusBadge } from '../../components/kit'
import { PageHeader } from '../../components/PageHeader'
import { Avatar, Empty, ErrorText, Modal, Spinner, useAction } from '../../components/ui'

const ROLE_ICON = { STUDENT: UserRound, TEACHER: GraduationCap, ADMIN: ShieldCheck } as const

export default function AdminUsers() {
  usePageTitle('Usuarios')
  const { user: me } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const [input, setInput] = useState('')
  const q = useDebounced(input)
  const [role, setRole] = useState<Role | ''>('')
  const [status, setStatus] = useState<'' | 'active' | 'inactive'>('')
  const [sort, setSort] = useState('created')
  const [dir, setDir] = useState<Dir>('desc')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [data, setData] = useState<PageDto<AdminUser> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [creating, setCreating] = useState(false)
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick(t => t + 1), [])
  const latest = useRef(0)

  useEffect(() => { setPage(0) }, [q, role, status, size])
  useEffect(() => {
    const id = ++latest.current
    api.admin.users({ q, role, status, sort, dir, page, size })
      .then(d => { if (id === latest.current) { setData(d); setError(null); setSelected(new Set()) } })
      .catch(e => { if (id === latest.current) setError(e instanceof Error ? e.message : 'No se pudo cargar la lista') })
  }, [q, role, status, sort, dir, page, size, tick])

  const onSort = (id: string) => { if (sort === id) setDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSort(id); setDir('asc') } }
  const items = data?.items ?? []
  const allOn = items.length > 0 && items.every(u => selected.has(u.id))
  const someOn = items.some(u => selected.has(u.id))
  const toggle = (id: number) => setSelected(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  const fail = (e: unknown) => toast(e instanceof Error ? e.message : 'No se pudo completar la acción', 'error')

  const changeRole = async (u: AdminUser, to: Role) => {
    const ok = await confirm({ title: 'Cambiar de rol', confirmLabel: 'Cambiar rol',
      message: <>¿Cambiar a <strong>{u.name}</strong> de {ROLE_LABEL[u.role]} a <strong>{ROLE_LABEL[to]}</strong>? Verá la aplicación de otra forma la próxima vez que cargue una página.</> })
    if (!ok) return
    try { await api.admin.setRole(u.id, to); toast(`${u.name} ahora es ${ROLE_LABEL[to].toLowerCase()}`); reload() } catch (e) { fail(e) }
  }
  const setActive = async (u: AdminUser, active: boolean) => {
    if (!active) {
      const ok = await confirm({ title: 'Desactivar cuenta', danger: true, confirmLabel: 'Desactivar',
        message: <>¿Desactivar la cuenta de <strong>{u.name}</strong>? Perderá el acceso de inmediato, incluso si tiene la sesión abierta. Sus datos se conservan y puedes reactivarla cuando quieras.</> })
      if (!ok) return
    }
    try { await api.admin.setActive(u.id, active); toast(active ? `Cuenta de ${u.name} activada` : `Cuenta de ${u.name} desactivada`); reload() } catch (e) { fail(e) }
  }
  const bulk = async (action: 'ACTIVATE' | 'DEACTIVATE') => {
    const ids = [...selected]
    if (action === 'DEACTIVATE') {
      const ok = await confirm({ title: 'Desactivar cuentas', danger: true, confirmLabel: `Desactivar ${ids.length}`,
        message: <>¿Desactivar <strong>{ids.length} {ids.length === 1 ? 'cuenta' : 'cuentas'}</strong>? Perderán el acceso de inmediato. Tu propia cuenta nunca se desactiva desde aquí.</> })
      if (!ok) return
    }
    try {
      const r = await api.admin.bulk(ids, action)
      toast(`${r.updated} ${r.updated === 1 ? 'cuenta actualizada' : 'cuentas actualizadas'}${r.skipped ? ` · ${r.skipped} sin cambios` : ''}`)
      reload()
    } catch (e) { fail(e) }
  }

  const actionsFor = (u: AdminUser): MenuAction[] => {
    const self = u.id === me?.id
    const roles = (['STUDENT', 'TEACHER', 'ADMIN'] as Role[]).filter(r => r !== u.role).map(r => {
      const Icon = ROLE_ICON[r]
      return { label: `Cambiar a ${ROLE_LABEL[r].toLowerCase()}`, icon: <Icon size={15} aria-hidden="true" />, disabled: self, onSelect: () => void changeRole(u, r) }
    })
    return [...roles, u.active
      ? { label: 'Desactivar cuenta', icon: <Ban size={15} aria-hidden="true" />, danger: true, disabled: self, onSelect: () => void setActive(u, false) }
      : { label: 'Activar cuenta', icon: <UserCheck size={15} aria-hidden="true" />, onSelect: () => void setActive(u, true) }]
  }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Administración' }, { label: 'Usuarios' }]} title="Usuarios" description="Cuentas de alumnos, profesores y administradores de la institución."
        actions={<button className="primary" onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" />Crear usuario</button>} />

      <div className="toolbar">
        <label className="search-field wide"><Search size={15} aria-hidden="true" /><span className="sr-only">Buscar usuarios</span>
          <input type="search" placeholder="Buscar por nombre o email" value={input} onChange={e => setInput(e.target.value)} /></label>
        <label className="toolbar-select"><span className="sr-only">Filtrar por rol</span>
          <select value={role} onChange={e => setRole(e.target.value as Role | '')}><option value="">Todos los roles</option>{(Object.keys(ROLE_LABEL) as Role[]).map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></label>
        <FilterPills label="Estado de la cuenta" value={status} onChange={setStatus} options={[{ key: '', label: 'Todas' }, { key: 'active', label: 'Activas' }, { key: 'inactive', label: 'Desactivadas' }]} />
      </div>

      <ErrorText error={error} />
      {selected.size > 0 && (
        <div className="bulk-bar" role="region" aria-label="Acciones en lote">
          <strong>{selected.size} {selected.size === 1 ? 'seleccionado' : 'seleccionados'}</strong>
          <button onClick={() => void bulk('ACTIVATE')}><UserCheck size={15} aria-hidden="true" />Activar</button>
          <button className="danger" onClick={() => void bulk('DEACTIVATE')}><Ban size={15} aria-hidden="true" />Desactivar</button>
          <button className="ghost" onClick={() => setSelected(new Set())}>Limpiar selección</button>
        </div>
      )}

      <Panel title="Cuentas" id="p-cuentas" flush>
        {!data && !error ? <Spinner /> : items.length === 0 ? <Empty icon={<UserRound size={20} />}>Ningún usuario coincide con los filtros.</Empty> : (
          <div className="dt-wrap">
            <table className="dt"><caption className="sr-only">Usuarios de la plataforma</caption>
              <thead><tr>
                <th scope="col" style={{ width: 40 }}><input type="checkbox" aria-label="Seleccionar todos los de esta página" checked={allOn} ref={el => { if (el) el.indeterminate = someOn && !allOn }}
                  onChange={() => setSelected(allOn ? new Set() : new Set(items.map(u => u.id)))} /></th>
                <SortTh id="name" label="Usuario" sort={sort} dir={dir} onSort={onSort} />
                <SortTh id="role" label="Rol" sort={sort} dir={dir} onSort={onSort} />
                <SortTh id="status" label="Estado" sort={sort} dir={dir} onSort={onSort} />
                <th scope="col" className="num">Clases</th>
                <SortTh id="seen" label="Último acceso" sort={sort} dir={dir} onSort={onSort} />
                <th scope="col" style={{ width: 48 }}><span className="sr-only">Acciones</span></th>
              </tr></thead>
              <tbody>{items.map(u => (
                <tr key={u.id} className={selected.has(u.id) ? 'sel' : undefined}>
                  <td><input type="checkbox" aria-label={`Seleccionar a ${u.name}`} checked={selected.has(u.id)} onChange={() => toggle(u.id)} disabled={u.id === me?.id} /></td>
                  <td><span className="cell-main"><Avatar name={u.name} userId={u.id} size="sm" /><span><span className="t">{u.name}{u.id === me?.id && <span className="faint"> (tú)</span>}</span><small>{u.email}</small></span></span></td>
                  <td><StatusBadge tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</StatusBadge></td>
                  <td><StatusBadge tone={u.active ? 'ok' : 'danger'}>{u.active ? 'Activa' : 'Desactivada'}</StatusBadge></td>
                  <td className="num">{u.role === 'ADMIN' ? '—' : u.courses}</td>
                  <td>{u.lastSeenAt ? timeAgo(u.lastSeenAt) : <span className="faint">Nunca</span>}</td>
                  <td><RowMenu label={`Acciones para ${u.name}`} actions={actionsFor(u)} /></td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
        {data && <Pager page={data.page} size={data.size} total={data.total} totalPages={data.totalPages} onPage={setPage} onSize={setSize} />}
      </Panel>

      {creating && <CreateUser onClose={() => setCreating(false)} onCreated={() => { setCreating(false); toast('Cuenta creada'); reload() }} />}
    </>
  )
}

function CreateUser({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'STUDENT' as Role })
  const [touched, setTouched] = useState(false)
  const { busy, error, run } = useAction()
  const errs = {
    name: f.name.trim() ? null : 'Escribe el nombre',
    email: /^\S+@\S+\.\S+$/.test(f.email.trim()) ? null : 'Escribe un email válido',
    password: f.password.length >= 8 ? null : 'Mínimo 8 caracteres',
  }
  const valid = !errs.name && !errs.email && !errs.password
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true)
    if (!valid) return
    if (await run(() => api.admin.createUser({ name: f.name.trim(), email: f.email.trim(), password: f.password, role: f.role }))) onCreated()
  }
  return (
    <Modal title="Crear usuario" onClose={onClose}>
      <form className="form-grid" onSubmit={e => void submit(e)} noValidate style={{ marginTop: 'var(--sp-sm)' }}>
        <Field label="Nombre completo" required error={touched ? errs.name : null}>{p => <input {...p} value={f.name} maxLength={100} onChange={e => setF({ ...f, name: e.target.value })} autoComplete="off" />}</Field>
        <Field label="Email" required error={touched ? errs.email : null}>{p => <input {...p} type="email" value={f.email} maxLength={200} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="off" />}</Field>
        <Field label="Contraseña inicial" required error={touched ? errs.password : null} hint="La persona podrá cambiarla en Ajustes después de entrar.">{p => <input {...p} type="password" value={f.password} maxLength={100} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="new-password" />}</Field>
        <Field label="Rol" required>{p => <select {...p} value={f.role} onChange={e => setF({ ...f, role: e.target.value as Role })}>{(Object.keys(ROLE_LABEL) as Role[]).map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>}</Field>
        <ErrorText error={error} />
        <div className="row" style={{ justifyContent: 'flex-end', gap: 'var(--sp-sm)' }}>
          <button type="button" onClick={onClose}>Cancelar</button>
          <button className="primary" type="submit" disabled={busy}>{busy ? 'Creando…' : 'Crear cuenta'}</button>
        </div>
      </form>
    </Modal>
  )
}
