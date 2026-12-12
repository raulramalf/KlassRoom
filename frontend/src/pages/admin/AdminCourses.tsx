import { useCallback, useEffect, useRef, useState } from 'react'
import { Archive, ArchiveRestore, BookOpen, Search } from 'lucide-react'
import { api, type AdminCourse, type PageDto } from '../../lib/api'
import { useDebounced } from '../../lib/admin'
import { useConfirm } from '../../lib/confirm'
import { fmtDate } from '../../lib/format'
import { usePageTitle } from '../../lib/title'
import { useToast } from '../../lib/toast'
import { Pager, RowMenu, SortTh, type Dir } from '../../components/dt'
import { FilterPills, Panel, StatusBadge } from '../../components/kit'
import { PageHeader } from '../../components/PageHeader'
import { Empty, ErrorText, Spinner } from '../../components/ui'

export default function AdminCourses() {
  usePageTitle('Clases')
  const toast = useToast()
  const confirm = useConfirm()
  const [input, setInput] = useState('')
  const q = useDebounced(input)
  const [status, setStatus] = useState<'' | 'active' | 'archived'>('')
  const [sort, setSort] = useState('created')
  const [dir, setDir] = useState<Dir>('desc')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [data, setData] = useState<PageDto<AdminCourse> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick(t => t + 1), [])
  const latest = useRef(0)

  useEffect(() => { setPage(0) }, [q, status, size])
  useEffect(() => {
    const id = ++latest.current
    api.admin.courses({ q, status, sort, dir, page, size })
      .then(d => { if (id === latest.current) { setData(d); setError(null) } })
      .catch(e => { if (id === latest.current) setError(e instanceof Error ? e.message : 'No se pudo cargar la lista') })
  }, [q, status, sort, dir, page, size, tick])
  const onSort = (id: string) => { if (sort === id) setDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSort(id); setDir('asc') } }

  const archive = async (c: AdminCourse, archived: boolean) => {
    if (archived) {
      const ok = await confirm({ title: 'Archivar clase', danger: true, confirmLabel: 'Archivar',
        message: <>¿Archivar <strong>{c.title}</strong>? Dejará de aparecer en el panel de {c.teacherName} y de sus alumnos, pero no se borra nada y puedes restaurarla.</> })
      if (!ok) return
    }
    try { await api.admin.setArchived(c.id, archived); toast(archived ? 'Clase archivada' : 'Clase restaurada'); reload() }
    catch (e) { toast(e instanceof Error ? e.message : 'No se pudo completar la acción', 'error') }
  }

  const items = data?.items ?? []
  return (
    <>
      <PageHeader crumbs={[{ label: 'Administración' }, { label: 'Clases' }]} title="Clases" description="Todas las clases de la institución, con su profesor y su número de alumnos." />
      <div className="toolbar">
        <label className="search-field wide"><Search size={15} aria-hidden="true" /><span className="sr-only">Buscar clases</span>
          <input type="search" placeholder="Buscar por clase o profesor" value={input} onChange={e => setInput(e.target.value)} /></label>
        <FilterPills label="Estado de la clase" value={status} onChange={setStatus} options={[{ key: '', label: 'Todas' }, { key: 'active', label: 'Activas' }, { key: 'archived', label: 'Archivadas' }]} />
      </div>
      <ErrorText error={error} />
      <Panel title="Listado de clases" id="p-listado-clases" flush>
        {!data && !error ? <Spinner /> : items.length === 0 ? <Empty icon={<BookOpen size={20} />}>Ninguna clase coincide con los filtros.</Empty> : (
          <div className="dt-wrap">
            <table className="dt"><caption className="sr-only">Clases de la plataforma</caption>
              <thead><tr>
                <SortTh id="title" label="Clase" sort={sort} dir={dir} onSort={onSort} />
                <SortTh id="teacher" label="Profesor" sort={sort} dir={dir} onSort={onSort} />
                <th scope="col" className="num">Alumnos</th>
                <SortTh id="status" label="Estado" sort={sort} dir={dir} onSort={onSort} />
                <SortTh id="created" label="Creada" sort={sort} dir={dir} onSort={onSort} />
                <th scope="col" style={{ width: 48 }}><span className="sr-only">Acciones</span></th>
              </tr></thead>
              <tbody>{items.map(c => (
                <tr key={c.id}>
                  <td><span className="cell-main"><span className="dot-lg" style={{ background: c.color }} aria-hidden="true" /><span><span className="t">{c.title}</span>{c.section && <small>{c.section}</small>}</span></span></td>
                  <td>{c.teacherName}</td>
                  <td className="num">{c.students}</td>
                  <td><StatusBadge tone={c.archived ? 'neutral' : 'ok'}>{c.archived ? 'Archivada' : 'Activa'}</StatusBadge></td>
                  <td>{fmtDate(c.createdAt)}</td>
                  <td><RowMenu label={`Acciones para ${c.title}`} actions={[c.archived
                    ? { label: 'Restaurar clase', icon: <ArchiveRestore size={15} aria-hidden="true" />, onSelect: () => void archive(c, false) }
                    : { label: 'Archivar clase', icon: <Archive size={15} aria-hidden="true" />, danger: true, onSelect: () => void archive(c, true) }]} /></td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
        {data && <Pager page={data.page} size={data.size} total={data.total} totalPages={data.totalPages} onPage={setPage} onSize={setSize} />}
      </Panel>
    </>
  )
}
