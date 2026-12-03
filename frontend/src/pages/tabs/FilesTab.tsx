import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { CloudUpload, Download, FolderOpen, LayoutGrid, List, Search, Trash2, X } from 'lucide-react'
import { api, downloadFile, uploadLibraryFile, type LibraryFile } from '../../lib/api'
import { useBlobUrl } from '../../lib/blob'
import { fmtDate } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { ACCEPT, FileIcon, KIND, fileKind, fmtSize, rejectReason, type FileKind } from '../../components/files'
import Lightbox from '../../components/Lightbox'
import { Empty, Spinner } from '../../components/ui'

type Group = 'all' | 'image' | 'doc' | 'other'
const GROUPS: { key: Group; label: string }[] = [{ key: 'all', label: 'Todos' }, { key: 'image', label: 'Imágenes' }, { key: 'doc', label: 'Documentos' }, { key: 'other', label: 'Otros' }]
const groupOf = (k: FileKind): Group => k === 'image' ? 'image' : ['pdf', 'doc', 'text', 'sheet', 'slides'].includes(k) ? 'doc' : 'other'

interface Upload { key: number; name: string; progress: number; error?: string; done?: boolean }

function Preview({ f, kind, onOpen }: { f: LibraryFile; kind: FileKind; onOpen: () => void }) {
  const { url, failed, ref } = useBlobUrl(kind === 'image' ? `/api/files/${f.id}` : null, true)
  if (kind !== 'image') return <div className={`fprev fk-bg fk-${kind}`} aria-hidden="true"><FileIcon kind={kind} size={30} /></div>
  return (
    <button ref={ref} className="fprev img" onClick={onOpen} aria-label={`Ver imagen ${f.name}`}>
      {url ? <img src={url} alt="" loading="lazy" /> : <span className="ph" aria-hidden="true">{failed ? '!' : ''}</span>}
    </button>
  )
}

/** Biblioteca de archivos del curso: el profesor sube (arrastrando, eligiendo o pegando una captura) y todos descargan. */
export default function FilesTab({ courseId, teacher }: { courseId: number; teacher: boolean }) {
  const toast = useToast()
  const [files, setFiles] = useState<LibraryFile[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<Group>('all')
  const [sort, setSort] = useState<'recent' | 'name' | 'size'>('recent')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [uploads, setUploads] = useState<Upload[]>([])
  const [drag, setDrag] = useState(false)
  const [viewer, setViewer] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const seq = useRef(0)
  const depth = useRef(0)

  const load = useCallback(() => { api.library(courseId).then(setFiles).catch(e => setError(e.message)) }, [courseId])
  useEffect(load, [load])

  const patch = (key: number, p: Partial<Upload>) => setUploads(u => u.map(x => x.key === key ? { ...x, ...p } : x))

  const send = useCallback(async (list: File[]) => {
    if (!teacher || list.length === 0) return
    const entries = list.map(f => ({ f, key: ++seq.current }))
    setUploads(u => [...u, ...entries.map(e => ({ key: e.key, name: e.f.name, progress: 0 }))])
    let ok = 0
    for (const { f, key } of entries) {
      const bad = rejectReason(f)
      if (bad) { patch(key, { error: `«${f.name}» ${bad}` }); continue }
      try {
        const saved = await uploadLibraryFile(courseId, f, p => patch(key, { progress: p }))
        patch(key, { progress: 1, done: true }); ok++
        setFiles(prev => [saved, ...(prev ?? [])])
      } catch (e) { patch(key, { error: e instanceof Error ? e.message : 'No se pudo subir' }) }
    }
    if (ok) { toast(ok === 1 ? 'Archivo subido' : `${ok} archivos subidos`); setAnnounce(`${ok} archivo${ok === 1 ? '' : 's'} subido${ok === 1 ? '' : 's'}`) }
    window.setTimeout(() => setUploads(u => u.filter(x => !x.done)), 1800)
  }, [courseId, teacher, toast])

  // Pegar una captura o imagen del portapapeles
  useEffect(() => {
    if (!teacher) return
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      const imgs = Array.from(e.clipboardData?.files ?? []).filter(f => f.type.startsWith('image/'))
      if (imgs.length === 0) return
      e.preventDefault()
      send(imgs.map((f, i) => f.name && f.name !== 'image.png' ? f : new File([f], `captura-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}${imgs.length > 1 ? `-${i + 1}` : ''}.${f.type.split('/')[1] === 'jpeg' ? 'jpg' : f.type.split('/')[1]}`, { type: f.type })))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [teacher, send])

  const onDrop = (e: DragEvent) => { e.preventDefault(); depth.current = 0; setDrag(false); send(Array.from(e.dataTransfer.files)) }
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes('Files')
  const dragProps = teacher ? {
    onDragEnter: (e: DragEvent) => { if (hasFiles(e)) { e.preventDefault(); depth.current++; setDrag(true) } },
    onDragOver: (e: DragEvent) => { if (hasFiles(e)) e.preventDefault() },
    onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (depth.current === 0) setDrag(false) },
    onDrop,
  } : {}

  const remove = async (f: LibraryFile) => {
    if (!window.confirm(`¿Eliminar «${f.name}» de la biblioteca? Los alumnos dejarán de verlo.`)) return
    try { await api.deleteFile(f.id); setFiles(p => (p ?? []).filter(x => x.id !== f.id)); toast('Archivo eliminado') } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo eliminar', 'error') }
  }
  const dl = (f: { id: number; name: string }) => downloadFile(f.id, f.name).catch(e => toast(e.message, 'error'))

  const counts = useMemo(() => {
    const c: Record<Group, number> = { all: 0, image: 0, doc: 0, other: 0 }
    for (const f of files ?? []) { c.all++; c[groupOf(fileKind(f.contentType, f.name))]++ }
    return c
  }, [files])
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = (files ?? []).filter(f => (group === 'all' || groupOf(fileKind(f.contentType, f.name)) === group) && (!needle || f.name.toLowerCase().includes(needle)))
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    else if (sort === 'size') list.sort((a, b) => b.size - a.size)
    return list
  }, [files, q, group, sort])
  const images = useMemo(() => shown.filter(f => fileKind(f.contentType, f.name) === 'image'), [shown])

  if (error) return <Empty>{error}</Empty>
  if (!files) return <Spinner />

  return (
    <section className={`files-tab${drag ? ' dragging' : ''}`} aria-label="Biblioteca de archivos" {...dragProps}>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      {teacher && (
        <div className="dropzone">
          <span className="dz-ico" aria-hidden="true"><CloudUpload size={24} /></span>
          <div className="dz-copy"><strong>{drag ? 'Suelta los archivos para subirlos' : 'Arrastra archivos aquí'}</strong><span className="muted">o pega una captura con Ctrl+V. PDF, Office, imágenes y ZIP, hasta 10 MB cada uno.</span></div>
          <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={e => { send(Array.from(e.target.files ?? [])); e.target.value = '' }} />
          <button className="primary" onClick={() => input.current?.click()}><CloudUpload size={15} aria-hidden="true" />Elegir archivos</button>
        </div>
      )}

      {uploads.length > 0 && (
        <ul className="uploads" aria-label="Subidas en curso">
          {uploads.map(u => (
            <li key={u.key} className={u.error ? 'err' : u.done ? 'ok' : ''}>
              <span className="nm">{u.name}</span>
              {u.error ? <span className="error" role="alert">{u.error}</span>
                : <span className="pbar" role="progressbar" aria-label={`Subiendo ${u.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(u.progress * 100)}><span style={{ width: `${u.progress * 100}%` }} /></span>}
              {u.error && <button className="ghost icon small" onClick={() => setUploads(x => x.filter(y => y.key !== u.key))} aria-label="Descartar aviso"><X size={13} aria-hidden="true" /></button>}
            </li>
          ))}
        </ul>
      )}

      {files.length === 0 ? (
        <Empty icon={<FolderOpen size={22} />}><strong>Aún no hay archivos</strong><span>{teacher ? 'Sube apuntes, guías o imágenes para que todo el curso las tenga a mano.' : 'Cuando tu profesor suba material, aparecerá aquí.'}</span></Empty>
      ) : (
        <>
          <div className="filters">
            <label className="search-field"><span className="sr-only">Buscar archivos</span><Search size={14} aria-hidden="true" /><input type="search" placeholder="Buscar por nombre" value={q} onChange={e => setQ(e.target.value)} /></label>
            <div className="chipf" role="group" aria-label="Tipo de archivo">
              {GROUPS.map(g => <button key={g.key} className={group === g.key ? 'on' : ''} aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>{g.label} <span className="faint">{counts[g.key]}</span></button>)}
            </div>
            <span className="grow" />
            <label className="sort-field"><span className="muted">Ordenar</span>
              <select value={sort} onChange={e => setSort(e.target.value as typeof sort)}><option value="recent">Más recientes</option><option value="name">Nombre</option><option value="size">Tamaño</option></select>
            </label>
            <div className="viewtoggle" role="group" aria-label="Vista">
              <button aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label="Cuadrícula"><LayoutGrid size={15} aria-hidden="true" /></button>
              <button aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="Lista"><List size={15} aria-hidden="true" /></button>
            </div>
          </div>

          {shown.length === 0 ? <Empty icon={<Search size={22} />}><strong>Sin resultados</strong><span>Prueba con otro nombre o quita el filtro.</span></Empty> : (
            <ul className={`flib ${view}`}>
              {shown.map(f => {
                const kind = fileKind(f.contentType, f.name)
                const idx = images.findIndex(i => i.id === f.id)
                return (
                  <li key={f.id} className="fcard" data-spot>
                    <Preview f={f} kind={kind} onOpen={() => setViewer(idx)} />
                    <div className="fbody">
                      <span className="fname" title={f.name}>{f.name}</span>
                      <span className="fmeta">{KIND[kind].label} · {fmtSize(f.size)}</span>
                      <span className="fmeta faint">{f.uploaderName} · {fmtDate(f.createdAt)}</span>
                    </div>
                    <div className="fact">
                      <button className="small" onClick={() => dl(f)} aria-label={`Descargar ${f.name}`}><Download size={14} aria-hidden="true" />{view === 'grid' ? 'Descargar' : ''}</button>
                      {teacher && <button className="small danger icon" onClick={() => remove(f)} aria-label={`Eliminar ${f.name}`}><Trash2 size={14} aria-hidden="true" /></button>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      {viewer !== null && images.length > 0 && <Lightbox items={images} index={Math.min(viewer, images.length - 1)} onIndex={setViewer} onClose={() => setViewer(null)} onDownload={dl} />}
      {drag && <div className="drop-veil" aria-hidden="true"><CloudUpload size={34} /><strong>Suelta para subir a la biblioteca</strong></div>}
    </section>
  )
}
