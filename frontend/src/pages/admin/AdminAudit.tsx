import { useEffect, useRef, useState } from 'react'
import { History } from 'lucide-react'
import { api, type AuditEntry, type PageDto } from '../../lib/api'
import { ACTION_LABEL } from '../../lib/admin'
import { fmtDateTime } from '../../lib/format'
import { usePageTitle } from '../../lib/title'
import { Pager } from '../../components/dt'
import { Panel } from '../../components/kit'
import { PageHeader } from '../../components/PageHeader'
import { Empty, ErrorText, Spinner } from '../../components/ui'

export default function AdminAudit() {
  usePageTitle('Registro de actividad')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [data, setData] = useState<PageDto<AuditEntry> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const latest = useRef(0)
  useEffect(() => {
    const id = ++latest.current
    api.admin.audit(page, size).then(d => { if (id === latest.current) setData(d) }).catch(e => { if (id === latest.current) setError(e instanceof Error ? e.message : 'No se pudo cargar el registro') })
  }, [page, size])
  return (
    <>
      <PageHeader crumbs={[{ label: 'Administración' }, { label: 'Actividad' }]} title="Registro de actividad" description="Quién hizo qué en el espacio de administración, de lo más reciente a lo más antiguo." />
      <ErrorText error={error} />
      <Panel title="Acciones administrativas" id="p-acciones-admin" flush>
        {!data && !error ? <Spinner /> : (data?.items ?? []).length === 0 ? <Empty icon={<History size={20} />}>Todavía no hay acciones registradas.</Empty> : (
          <div className="dt-wrap"><table className="dt"><caption className="sr-only">Registro de acciones administrativas</caption>
            <thead><tr><th scope="col">Fecha</th><th scope="col">Administrador</th><th scope="col">Acción</th><th scope="col">Sobre</th><th scope="col">Detalle</th></tr></thead>
            <tbody>{data!.items.map(a => (
              <tr key={a.id}><td>{fmtDateTime(a.createdAt)}</td><td>{a.actorName}</td><td>{ACTION_LABEL[a.action] ?? a.action}</td><td>{a.targetLabel ?? '—'}</td><td>{a.detail ?? '—'}</td></tr>))}</tbody>
          </table></div>
        )}
        {data && <Pager page={data.page} size={data.size} total={data.total} totalPages={data.totalPages} onPage={setPage} onSize={s => { setSize(s); setPage(0) }} />}
      </Panel>
    </>
  )
}
