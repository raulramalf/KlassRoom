import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, ChevronRight, CloudUpload, Download, Folder, FolderInput, FolderOpen, FolderPlus, LayoutGrid, List, Pencil, Search, Trash2, X } from 'lucide-react'
import { api, downloadFile, uploadLibraryFile, type LibraryFile, type LibraryFolder } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useBlobUrl } from '../../lib/blob'
import { fmtDate } from '../../lib/format'
import { useToast } from '../../lib/toast'
import { useConfirm } from '../../lib/confirm'
import { ACCEPT, FileIcon, KIND, fileKind, fmtSize, rejectReason, type FileKind } from '../../components/files'
import Lightbox from '../../components/Lightbox'
import { Empty, ErrorText, Modal, Spinner, useAction } from '../../components/ui'

type Group = 'all' | 'image' | 'doc' | 'other'
const GROUPS: { key: Group; label: string }[] = [{ key: 'all', label: 'Todos' }, { key: 'image', label: 'Imágenes' }, { key: 'doc', label: 'Documentos' }, { key: 'other', label: 'Otros' }]
const groupOf = (k: FileKind): Group => k === 'image' ? 'image' : ['pdf', 'doc', 'text', 'sheet', 'slides'].includes(k) ? 'doc' : 'other'
const MOVE_TYPE = 'application/x-klassroom-file'
const MAX_DEPTH = 3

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

/** Crear o renombrar una carpeta. */
function FolderModal({ initial, onClose, onSubmit }: { initial?: string; onClose: () => void; onSubmit: (name: string) => Promise<unknown> }) {
  const [name, setName] = useState(initial ?? '')
  const { busy, error, run } = useAction()
  const submit = async (e: FormEvent) => { e.preventDefault(); if (await run(async () => { await onSubmit(name); return true })) onClose() }
  return (
    <Modal title={initial ? 'Renombrar carpeta' : 'Nueva carpeta'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label>Nombre<input value={name} onChange={e => setName(e.target.value)} maxLength={80} required autoFocus placeholder="Tema 1" /></label>
        <ErrorText error={error} />
        <div className="row between"><span /><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy || !name.trim()}>{initial ? 'Guardar' : 'Crear carpeta'}</button></div></div>
      </form>
    </Modal>
  )
}

/** Elegir la carpeta de destino de un archivo. */
function MoveModal({ file, folders, onClose, onMove }: { file: LibraryFile; folders: LibraryFolder[]; onClose: () => void; onMove: (folderId: number | null) => Promise<unknown> }) {
  const [target, setTarget] = useState<number | null>(file.folderId)
  const { busy, error, run } = useAction()
  const rows = useMemo(() => {
    const out: { f: LibraryFolder | null; depth: number }[] = [{ f: null, depth: 0 }]
    const walk = (parent: number | null, depth: number) => folders.filter(x => x.parentId === parent).forEach(x => { out.push({ f: x, depth }); walk(x.id, depth + 1) })
    walk(null, 1)
    return out
  }, [folders])
  return (
    <Modal title={`Mover «${file.name}»`} onClose={onClose}>
      <form className="stack" onSubmit={async e => { e.preventDefault(); if (await run(async () => { await onMove(target); return true })) onClose() }}>
        <fieldset className="move-list"><legend className="sr-only">Carpeta de destino</legend>
          {rows.map(({ f, depth }) => (
            <label key={f?.id ?? 'root'} className="move-row" style={{ paddingLeft: 8 + depth * 18 }}>
              <input type="radio" name="dest" checked={target === (f?.id ?? null)} onChange={() => setTarget(f?.id ?? null)} />
              {f ? <Folder size={15} aria-hidden="true" /> : <FolderOpen size={15} aria-hidden="true" />}{f ? f.name : 'Biblioteca (raíz)'}
            </label>
          ))}
        </fieldset>
        <ErrorText error={error} />
        <div className="row between"><span /><div className="row"><button type="button" onClick={onClose}>Cancelar</button><button className="primary" disabled={busy || target === file.folderId}>Mover aquí</button></div></div>
      </form>
    </Modal>
  )
}

/**
 * Biblioteca de archivos del curso, con carpetas. El profesor sube y organiza (arrastrando, eligiendo o pegando capturas);
 * los alumnos pueden proponer archivos (si el curso lo permite) y el profesor los aprueba antes de que los vea el resto.
 */
export default function FilesTab({ courseId, teacher, studentUploads }: { courseId: number; teacher: boolean; studentUploads: boolean }) {
  const toast = useToast()
  const confirm = useConfirm()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const rawFolder = Number(params.get('carpeta'))
  const [files, setFiles] = useState<LibraryFile[] | null>(null)
  const [folders, setFolders] = useState<LibraryFolder[]>([])
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<Group>('all')
  const [sort, setSort] = useState<'recent' | 'name' | 'size'>('recent')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [uploads, setUploads] = useState<Upload[]>([])
  const [drag, setDrag] = useState(false)
  const [viewer, setViewer] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')
  const [folderModal, setFolderModal] = useState<{ rename?: LibraryFolder } | null>(null)
  const [moving, setMoving] = useState<LibraryFile | null>(null)
  const [overFolder, setOverFolder] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const seq = useRef(0)
  const depth = useRef(0)
  const canUpload = teacher || studentUploads

  const load = useCallback(() => {
    Promise.all([api.library(courseId), api.libraryFolders(courseId)]).then(([f, d]) => { setFiles(f); setFolders(d) }).catch(e => setError(e.message))
  }, [courseId])
  useEffect(load, [load])

  // Carpeta actual (la URL manda: la flecha "atrás" y los enlaces funcionan). Si ya no existe, se vuelve a la raíz.
  const folderId = folders.some(f => f.id === rawFolder) ? rawFolder : null
  const withFolder = useCallback((id: number | null) => { const n = new URLSearchParams(params); if (id === null) n.delete('carpeta'); else n.set('carpeta', String(id)); return n }, [params])
  useEffect(() => { if (files && rawFolder && folderId === null) setParams(withFolder(null), { replace: true }) }, [files, rawFolder, folderId, setParams, withFolder])
  const open = (id: number | null) => { setQ(''); setParams(withFolder(id)) }
  const byId = useMemo(() => new Map(folders.map(f => [f.id, f])), [folders])
  const pathOf = useCallback((id: number | null) => {
    const out: LibraryFolder[] = []
    for (let f = id === null ? undefined : byId.get(id); f; f = f.parentId === null ? undefined : byId.get(f.parentId)) out.unshift(f)
    return out
  }, [byId])
  const path = pathOf(folderId)

  const patch = (key: number, p: Partial<Upload>) => setUploads(u => u.map(x => x.key === key ? { ...x, ...p } : x))

  const send = useCallback(async (list: File[]) => {
    if (!canUpload || list.length === 0) return
    const target = folderId
    const entries = list.map(f => ({ f, key: ++seq.current }))
    setUploads(u => [...u, ...entries.map(e => ({ key: e.key, name: e.f.name, progress: 0 }))])
    let ok = 0
    for (const { f, key } of entries) {
      const bad = rejectReason(f)
      if (bad) { patch(key, { error: `«${f.name}» ${bad}` }); continue }
      try {
        const saved = await uploadLibraryFile(courseId, f, p => patch(key, { progress: p }), target)
        patch(key, { progress: 1, done: true }); ok++
        setFiles(prev => [saved, ...(prev ?? [])])
      } catch (e) { patch(key, { error: e instanceof Error ? e.message : 'No se pudo subir' }) }
    }
    if (ok) {
      const msg = teacher ? (ok === 1 ? 'Archivo subido' : `${ok} archivos subidos`) : (ok === 1 ? 'Archivo enviado: aparecerá cuando el profesor lo apruebe' : `${ok} archivos enviados: aparecerán cuando el profesor los apruebe`)
      toast(msg); setAnnounce(msg)
    }
    window.setTimeout(() => setUploads(u => u.filter(x => !x.done)), 1800)
  }, [courseId, canUpload, teacher, folderId, toast])

  // Pegar una captura o imagen del portapapeles
  useEffect(() => {
    if (!canUpload) return
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      const imgs = Array.from(e.clipboardData?.files ?? []).filter(f => f.type.startsWith('image/'))
      if (imgs.length === 0) return
      e.preventDefault()
      const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')
      send(imgs.map((f, i) => f.name && f.name !== 'image.png' ? f : new File([f], `captura-${stamp}${imgs.length > 1 ? `-${i + 1}` : ''}.${f.type.split('/')[1] === 'jpeg' ? 'jpg' : f.type.split('/')[1]}`, { type: f.type })))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [canUpload, send])

  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes('Files')
  const dragProps = canUpload ? {
    onDragEnter: (e: DragEvent) => { if (hasFiles(e)) { e.preventDefault(); depth.current++; setDrag(true) } },
    onDragOver: (e: DragEvent) => { if (hasFiles(e)) e.preventDefault() },
    onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (depth.current === 0) setDrag(false) },
    onDrop: (e: DragEvent) => { if (!hasFiles(e)) return; e.preventDefault(); depth.current = 0; setDrag(false); send(Array.from(e.dataTransfer.files)) },
  } : {}

  // ---- acciones ----
  const fail = (e: unknown, fallback: string) => toast(e instanceof Error ? e.message : fallback, 'error')
  const dl = (f: { id: number; name: string }) => downloadFile(f.id, f.name).catch(e => toast(e.message, 'error'))
  const remove = async (f: LibraryFile) => {
    const own = f.uploaderId === user?.id && !f.approved
    const verb = own ? 'Retirar' : f.approved ? 'Eliminar' : 'Rechazar'
    if (!(await confirm({ title: `${verb} archivo`, danger: true, confirmLabel: verb, message: own ? `¿Retirar «${f.name}»?` : f.approved ? `¿Eliminar «${f.name}» de la biblioteca? Los alumnos dejarán de verlo.` : `¿Rechazar «${f.name}»? Se eliminará y se avisará a ${f.uploaderName}.` }))) return
    try { await api.deleteFile(f.id); setFiles(p => (p ?? []).filter(x => x.id !== f.id)); toast(own ? 'Archivo retirado' : f.approved ? 'Archivo eliminado' : 'Archivo rechazado') } catch (e) { fail(e, 'No se pudo eliminar') }
  }
  const approve = async (f: LibraryFile) => {
    try { const saved = await api.approveFile(f.id); setFiles(p => (p ?? []).map(x => x.id === f.id ? saved : x)); toast(`«${f.name}» publicado`) } catch (e) { fail(e, 'No se pudo aprobar') }
  }
  const moveFile = async (f: LibraryFile, to: number | null) => {
    if (f.folderId === to) return
    const saved = await api.moveFile(f.id, to)
    setFiles(p => (p ?? []).map(x => x.id === f.id ? saved : x))
    toast(`Movido a ${to === null ? 'la raíz' : `«${byId.get(to)?.name}»`}`)
  }
  const dropOnFolder = (e: DragEvent, to: number | null) => {
    if (!e.dataTransfer.types.includes(MOVE_TYPE)) return
    e.preventDefault()
    const f = (files ?? []).find(x => x.id === Number(e.dataTransfer.getData(MOVE_TYPE)))
    if (f) moveFile(f, to).catch(err => fail(err, 'No se pudo mover'))
  }
  const acceptMove = (e: DragEvent) => { if (e.dataTransfer.types.includes(MOVE_TYPE)) e.preventDefault() }
  const deleteFolder = async (f: LibraryFolder) => {
    if (!(await confirm({ title: 'Eliminar carpeta', danger: true, confirmLabel: 'Eliminar', message: `¿Eliminar la carpeta «${f.name}»? Solo se puede si está vacía.` }))) return
    try { await api.deleteFolder(f.id); setFolders(p => p.filter(x => x.id !== f.id)); toast('Carpeta eliminada') } catch (e) { fail(e, 'No se pudo eliminar la carpeta') }
  }

  // ---- datos derivados ----
  const visible = useMemo(() => (files ?? []).filter(f => f.approved || f.uploaderId === user?.id), [files, user])
  const pending = useMemo(() => (files ?? []).filter(f => !f.approved), [files])
  const inside = useCallback((fileFolder: number | null, ancestor: number) => {
    for (let id = fileFolder; id !== null; id = byId.get(id)?.parentId ?? null) if (id === ancestor) return true
    return false
  }, [byId])
  const countOf = useCallback((id: number) => visible.filter(f => f.approved && inside(f.folderId, id)).length + folders.filter(x => x.id !== id && inside(x.id, id)).length, [visible, folders, inside])

  const needle = q.trim().toLowerCase()
  const subfolders = useMemo(() => folders.filter(f => needle ? f.name.toLowerCase().includes(needle) : f.parentId === folderId), [folders, needle, folderId])
  const listed = useMemo(() => {
    // El profesor ve las propuestas pendientes en su panel; el alumno ve las suyas junto al resto.
    const base = visible.filter(f => !teacher || f.approved)
    const here = needle ? base : base.filter(f => f.folderId === folderId)
    const list = here.filter(f => (group === 'all' || groupOf(fileKind(f.contentType, f.name)) === group) && (!needle || f.name.toLowerCase().includes(needle)))
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    else if (sort === 'size') list.sort((a, b) => b.size - a.size)
    return list
  }, [visible, teacher, needle, folderId, group, sort])
  const counts = useMemo(() => {
    const c: Record<Group, number> = { all: 0, image: 0, doc: 0, other: 0 }
    for (const f of visible.filter(x => (!teacher || x.approved) && (needle || x.folderId === folderId))) { if (needle && !f.name.toLowerCase().includes(needle)) continue; c.all++; c[groupOf(fileKind(f.contentType, f.name))]++ }
    return c
  }, [visible, teacher, needle, folderId])
  const images = useMemo(() => listed.filter(f => fileKind(f.contentType, f.name) === 'image'), [listed])
  const folderLabel = (id: number | null) => pathOf(id).map(f => f.name).join(' / ')

  if (error) return <Empty>{error}</Empty>
  if (!files) return <Spinner />
  const nothing = files.length === 0 && folders.length === 0

  return (
    <section className={`files-tab${drag ? ' dragging' : ''}`} aria-label="Biblioteca de archivos" {...dragProps}>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      {canUpload && (
        <div className="dropzone">
          <span className="dz-ico" aria-hidden="true"><CloudUpload size={24} /></span>
          <div className="dz-copy">
            <strong>{drag ? 'Suelta los archivos para subirlos' : teacher ? 'Arrastra archivos aquí' : 'Propón un archivo para la biblioteca'}</strong>
            <span className="muted">{teacher ? 'o pega una captura con Ctrl+V. ' : 'El profesor lo revisará antes de publicarlo. '}PDF, Office, imágenes y ZIP, hasta 10 MB cada uno.{path.length > 0 && <> Se guardará en <strong>{path[path.length - 1]!.name}</strong>.</>}</span>
          </div>
          <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={e => { send(Array.from(e.target.files ?? [])); e.target.value = '' }} />
          <button className="primary" onClick={() => input.current?.click()}><CloudUpload size={15} aria-hidden="true" />{teacher ? 'Elegir archivos' : 'Proponer archivo'}</button>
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

      {teacher && pending.length > 0 && (
        <section className="pending-panel" aria-labelledby="pend-h">
          <h2 id="pend-h" className="section-title">Pendientes de aprobar <span className="count">{pending.length}</span></h2>
          <ul className="pend-list">
            {pending.map(f => (
              <li key={f.id} className="pend-item">
                <FileIcon kind={fileKind(f.contentType, f.name)} />
                <div className="pend-info"><button className="linklike" onClick={() => dl(f)} title="Descargar para revisarlo">{f.name}</button>
                  <span className="fmeta">{f.uploaderName} · {fmtSize(f.size)} · {fmtDate(f.createdAt)}{f.folderId !== null && <> · en {folderLabel(f.folderId)}</>}</span></div>
                <button className="small primary" onClick={() => approve(f)} aria-label={`Aprobar ${f.name}`}><Check size={14} aria-hidden="true" />Aprobar</button>
                <button className="small danger" onClick={() => remove(f)} aria-label={`Rechazar ${f.name}`}><X size={14} aria-hidden="true" />Rechazar</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {nothing && (
        <Empty icon={<FolderOpen size={22} />}><strong>Aún no hay archivos</strong><span>{teacher ? 'Sube apuntes, guías o imágenes y organízalos en carpetas.' : studentUploads ? 'Cuando tu profesor suba material, aparecerá aquí. También puedes proponer archivos.' : 'Cuando tu profesor suba material, aparecerá aquí.'}</span></Empty>
      )}
      {(!nothing || teacher) && (
        <>
          <div className="fbar">
            <nav className="fcrumbs" aria-label="Ruta de carpetas">
              <ol>
                <li><button className={path.length === 0 ? 'cur' : ''} aria-current={path.length === 0 ? 'page' : undefined} onClick={() => open(null)} onDragOver={acceptMove} onDrop={e => dropOnFolder(e, null)}><FolderOpen size={14} aria-hidden="true" />Biblioteca</button></li>
                {path.map((f, i) => (
                  <li key={f.id}><ChevronRight size={13} aria-hidden="true" /><button className={i === path.length - 1 ? 'cur' : ''} aria-current={i === path.length - 1 ? 'page' : undefined} onClick={() => open(f.id)} onDragOver={acceptMove} onDrop={e => dropOnFolder(e, f.id)}>{f.name}</button></li>
                ))}
              </ol>
            </nav>
            {teacher && <button className="small" onClick={() => setFolderModal({})} disabled={path.length >= MAX_DEPTH} title={path.length >= MAX_DEPTH ? `Máximo ${MAX_DEPTH} niveles de carpetas` : undefined}><FolderPlus size={14} aria-hidden="true" />Nueva carpeta</button>}
          </div>

          {!nothing && (
            <div className="filters">
              <label className="search-field"><span className="sr-only">Buscar archivos</span><Search size={14} aria-hidden="true" /><input type="search" placeholder="Buscar en toda la biblioteca" value={q} onChange={e => setQ(e.target.value)} /></label>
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
          )}

          {subfolders.length > 0 && (
            <ul className="folds" aria-label="Carpetas">
              {subfolders.map(f => (
                <li key={f.id} className={`fold${overFolder === f.id ? ' over' : ''}`} data-spot onDragOver={acceptMove}
                  onDragEnter={e => { if (e.dataTransfer.types.includes(MOVE_TYPE)) setOverFolder(f.id) }} onDragLeave={() => setOverFolder(null)}
                  onDrop={e => { setOverFolder(null); dropOnFolder(e, f.id) }}>
                  <button className="fold-open" onClick={() => open(f.id)} aria-label={`Abrir carpeta ${f.name}`}>
                    <span className="fold-ico" aria-hidden="true"><Folder size={20} /></span>
                    <span className="fbody"><span className="fname" title={f.name}>{f.name}</span><span className="fmeta">{needle && f.parentId !== null ? `en ${folderLabel(f.parentId)} · ` : ''}{countOf(f.id)} {countOf(f.id) === 1 ? 'elemento' : 'elementos'}</span></span>
                  </button>
                  {teacher && (
                    <div className="fact">
                      <button className="small icon" onClick={() => setFolderModal({ rename: f })} aria-label={`Renombrar carpeta ${f.name}`}><Pencil size={13} aria-hidden="true" /></button>
                      <button className="small danger icon" onClick={() => deleteFolder(f)} aria-label={`Eliminar carpeta ${f.name}`}><Trash2 size={13} aria-hidden="true" /></button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {listed.length === 0 ? (
            subfolders.length === 0 && !nothing && <Empty icon={needle ? <Search size={22} /> : <FolderOpen size={22} />}><strong>{needle ? 'Sin resultados' : 'Esta carpeta está vacía'}</strong><span>{needle ? 'Prueba con otro nombre o quita el filtro.' : teacher ? 'Arrastra archivos aquí o muévelos desde otra carpeta.' : 'Aún no hay nada en esta carpeta.'}</span></Empty>
          ) : (
            <ul className={`flib ${view}`}>
              {listed.map(f => {
                const kind = fileKind(f.contentType, f.name)
                const idx = images.findIndex(i => i.id === f.id)
                const mine = f.uploaderId === user?.id
                return (
                  <li key={f.id} className={`fcard${f.approved ? '' : ' is-pending'}`} data-spot draggable={teacher && f.approved}
                    onDragStart={e => { e.dataTransfer.setData(MOVE_TYPE, String(f.id)); e.dataTransfer.effectAllowed = 'move' }}>
                    <Preview f={f} kind={kind} onOpen={() => setViewer(idx)} />
                    <div className="fbody">
                      <span className="fname" title={f.name}>{f.name}</span>
                      {!f.approved && <span className="badge warn">Pendiente de aprobación</span>}
                      <span className="fmeta">{KIND[kind].label} · {fmtSize(f.size)}</span>
                      <span className="fmeta faint">{f.uploaderName} · {fmtDate(f.createdAt)}</span>
                      {needle && f.folderId !== null && <span className="fmeta faint">en {folderLabel(f.folderId)}</span>}
                    </div>
                    <div className="fact">
                      <button className="small" onClick={() => dl(f)} aria-label={`Descargar ${f.name}`}><Download size={14} aria-hidden="true" />{view === 'grid' ? 'Descargar' : ''}</button>
                      {teacher && f.approved && <button className="small icon" onClick={() => setMoving(f)} aria-label={`Mover ${f.name}`} title="Mover a otra carpeta"><FolderInput size={14} aria-hidden="true" /></button>}
                      {teacher && f.approved && <button className="small danger icon" onClick={() => remove(f)} aria-label={`Eliminar ${f.name}`}><Trash2 size={14} aria-hidden="true" /></button>}
                      {!teacher && mine && !f.approved && <button className="small danger" onClick={() => remove(f)} aria-label={`Retirar ${f.name}`}><X size={14} aria-hidden="true" />Retirar</button>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {viewer !== null && images.length > 0 && <Lightbox items={images} index={Math.min(viewer, images.length - 1)} onIndex={setViewer} onClose={() => setViewer(null)} onDownload={dl} />}
      {folderModal && (
        <FolderModal initial={folderModal.rename?.name} onClose={() => setFolderModal(null)}
          onSubmit={async name => {
            if (folderModal.rename) { const r = await api.renameFolder(folderModal.rename.id, name); setFolders(p => p.map(x => x.id === r.id ? r : x)); toast('Carpeta renombrada') }
            else { const r = await api.createFolder(courseId, name, folderId); setFolders(p => [...p, r].sort((a, b) => a.name.localeCompare(b.name, 'es'))); toast('Carpeta creada') }
          }} />
      )}
      {moving && <MoveModal file={moving} folders={folders} onClose={() => setMoving(null)} onMove={to => moveFile(moving, to)} />}
      {drag && <div className="drop-veil" aria-hidden="true"><CloudUpload size={34} /><strong>{teacher ? 'Suelta para subir a la biblioteca' : 'Suelta para proponer el archivo'}</strong></div>}
    </section>
  )
}
