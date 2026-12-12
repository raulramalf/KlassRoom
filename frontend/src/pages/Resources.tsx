import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, FolderOpen } from 'lucide-react'
import { api, downloadFile, type Course, type LibraryFile } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fmtDate } from '../lib/format'
import { usePageTitle } from '../lib/title'
import { useToast } from '../lib/toast'
import { FileIcon, fileKind, fmtSize } from '../components/files'
import { Panel } from '../components/kit'
import { PageHeader } from '../components/PageHeader'
import { Empty, Spinner } from '../components/ui'
import FilesTab from './tabs/FilesTab'

/** Recursos: archivos recientes de todas tus clases y la biblioteca completa de la clase elegida. */
export default function ResourcesPage() {
  usePageTitle('Recursos')
  const { user } = useAuth()
  const toast = useToast()
  const teacher = user?.role === 'TEACHER'
  const [params, setParams] = useSearchParams()
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [recent, setRecent] = useState<(LibraryFile & { course: Course })[]>([])

  useEffect(() => {
    api.courses().then(async cs => {
      setCourses(cs)
      const lists = await Promise.all(cs.map(c => api.library(c.id).then(fs => fs.filter(f => f.approved).map(f => ({ ...f, course: c }))).catch(() => [])))
      setRecent(lists.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6))
    }).catch(() => setCourses([]))
  }, [])

  if (!courses) return <Spinner />
  const selected = courses.find(c => c.id === Number(params.get('clase'))) ?? courses[0]
  const dl = (f: { id: number; name: string }) => downloadFile(f.id, f.name).catch(e => toast(e.message, 'error'))

  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Recursos' }]} title="Recursos" description="La biblioteca de archivos de cada clase: apuntes, guías, imágenes y más." />
      {courses.length === 0 ? <Empty icon={<FolderOpen size={22} />}><strong>Aún no tienes clases</strong><span>Los recursos de tus clases aparecerán aquí.</span></Empty> : (
        <>
          {recent.length > 0 && (
            <div style={{ marginBottom: 'var(--sp-lg)' }}>
              <Panel title="Archivos recientes" flush>
                <ul className="recent-files">
                  {recent.map(f => (
                    <li key={f.id} className="row-item">
                      <FileIcon kind={fileKind(f.contentType, f.name)} />
                      <div className="grow"><span className="t">{f.name}</span><small><span className="cdot" style={{ background: f.course.color, display: 'inline-block', marginRight: 6 }} aria-hidden="true" />{f.course.title} · {fmtSize(f.size)} · {fmtDate(f.createdAt)}</small></div>
                      <button className="small" onClick={() => dl(f)} aria-label={`Descargar ${f.name}`}><Download size={14} aria-hidden="true" />Descargar</button>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          )}
          <div className="toolbar" role="group" aria-label="Clase">
            <div className="pills">
              {courses.map(c => (
                <button key={c.id} className={`pill${selected?.id === c.id ? ' on' : ''}`} aria-pressed={selected?.id === c.id} onClick={() => setParams(p => { const n = new URLSearchParams(p); n.set('clase', String(c.id)); n.delete('carpeta'); return n })}>
                  <span className="cdot" style={{ background: c.color }} aria-hidden="true" />{c.title}
                </button>
              ))}
            </div>
          </div>
          {selected && <FilesTab key={selected.id} courseId={selected.id} teacher={teacher} studentUploads={selected.studentUploads} />}
        </>
      )}
    </>
  )
}
