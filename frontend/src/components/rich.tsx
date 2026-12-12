import { Fragment, useRef, useState, type ReactNode } from 'react'
import { Bold, Italic, Link as LinkIcon, List, ListOrdered } from 'lucide-react'
import { safeHref } from '../lib/format'

/**
 * Texto con formato ligero (Markdown reducido): **negrita**, *cursiva*, listas con «- » o «1. », enlaces [texto](https://…) y párrafos.
 * Se convierte en elementos de React, nunca en HTML: lo que escriba una persona no puede inyectar código.
 */
const INLINE = /(\*\*[^*\n]+\*\*|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\([^)\s]+\))/g

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (link) {
      const href = safeHref(link[2]!)
      return href ? <a key={i} href={href} target="_blank" rel="noopener noreferrer">{link[1]}</a> : <Fragment key={i}>{part}</Fragment>
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks: ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let para: string[] = []
  const flushPara = () => { if (para.length) { blocks.push(<p key={blocks.length}>{para.flatMap((l, i) => i ? [<br key={`b${i}`} />, ...inline(l)] : inline(l))}</p>); para = [] } }
  const flushList = () => {
    if (!list) return
    const Tag = list.ordered ? 'ol' : 'ul'
    blocks.push(<Tag key={blocks.length}>{list.items.map((it, i) => <li key={i}>{inline(it)}</li>)}</Tag>)
    list = null
  }
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line), num = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    if (bullet || num) {
      flushPara()
      const ordered = !!num
      if (list && list.ordered !== ordered) flushList()
      list = list ?? { ordered, items: [] }
      list.items.push((bullet ?? num)![1]!)
    } else if (!line.trim()) { flushPara(); flushList() }
    else { flushList(); para.push(line) }
  }
  flushPara(); flushList()
  return <div className={`rich${className ? ` ${className}` : ''}`}>{blocks}</div>
}

/** Editor con barra de formato (negrita, cursiva, listas, enlace) y pestaña de vista previa. */
export function RichEditor({ id, value, onChange, maxLength = 4000, label, placeholder }: { id: string; value: string; onChange: (v: string) => void; maxLength?: number; label: string; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [preview, setPreview] = useState(false)

  /** Aplica el formato a la selección y devuelve el foco con la selección ajustada. */
  const wrap = (before: string, after = before, fallback = 'texto') => {
    const el = ref.current; if (!el) return
    const a = el.selectionStart, b = el.selectionEnd, sel = value.slice(a, b) || fallback
    const next = value.slice(0, a) + before + sel + after + value.slice(b)
    if (next.length > maxLength) return
    onChange(next)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + sel.length) })
  }
  const prefixLines = (make: (i: number) => string) => {
    const el = ref.current; if (!el) return
    const a = el.selectionStart, b = el.selectionEnd
    const start = value.lastIndexOf('\n', a - 1) + 1
    const endIdx = value.indexOf('\n', b); const end = endIdx === -1 ? value.length : endIdx
    const lines = value.slice(start, end).split('\n').map((l, i) => make(i) + l.replace(/^\s*([-*]|\d+[.)])\s+/, ''))
    const next = value.slice(0, start) + lines.join('\n') + value.slice(end)
    if (next.length > maxLength) return
    onChange(next)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start, start + lines.join('\n').length) })
  }
  /** Inserta [texto](https://) y deja seleccionada la dirección para escribirla (sin diálogos del navegador). */
  const link = () => {
    const el = ref.current; if (!el) return
    const a = el.selectionStart, b = el.selectionEnd, sel = value.slice(a, b) || 'texto del enlace'
    const url = 'https://'
    const next = value.slice(0, a) + `[${sel}](${url})` + value.slice(b)
    if (next.length > maxLength) return
    onChange(next)
    const from = a + sel.length + 3
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(from, from + url.length) })
  }

  return (
    <div className="rich-editor">
      <div className="rich-bar" role="toolbar" aria-label={`Formato de ${label}`}>
        <button type="button" className="ghost icon small" aria-label="Negrita" disabled={preview} onClick={() => wrap('**')}><Bold size={15} aria-hidden="true" /></button>
        <button type="button" className="ghost icon small" aria-label="Cursiva" disabled={preview} onClick={() => wrap('*')}><Italic size={15} aria-hidden="true" /></button>
        <button type="button" className="ghost icon small" aria-label="Lista con viñetas" disabled={preview} onClick={() => prefixLines(() => '- ')}><List size={15} aria-hidden="true" /></button>
        <button type="button" className="ghost icon small" aria-label="Lista numerada" disabled={preview} onClick={() => prefixLines(i => `${i + 1}. `)}><ListOrdered size={15} aria-hidden="true" /></button>
        <button type="button" className="ghost icon small" aria-label="Enlace" disabled={preview} onClick={link}><LinkIcon size={15} aria-hidden="true" /></button>
        <span className="rich-tabs" role="group" aria-label="Modo del editor">
          <button type="button" className={`small${preview ? '' : ' on'}`} aria-pressed={!preview} onClick={() => setPreview(false)}>Escribir</button>
          <button type="button" className={`small${preview ? ' on' : ''}`} aria-pressed={preview} onClick={() => setPreview(true)}>Vista previa</button>
        </span>
      </div>
      {preview
        ? <div className="rich-preview">{value.trim() ? <RichText text={value} /> : <p className="muted">Nada que previsualizar todavía.</p>}</div>
        : <textarea id={id} ref={ref} value={value} onChange={e => onChange(e.target.value)} maxLength={maxLength} placeholder={placeholder} aria-label={label} rows={6} />}
      <small className="field-hint">Formato: **negrita**, *cursiva*, listas con «- » o «1. » y [enlaces](https://…). {value.length}/{maxLength}</small>
    </div>
  )
}
