import { useCallback, useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { useDismiss } from './ui'

export interface FilterGroup { id: string; label: string; options: string[] }
export type FilterState = Record<string, string[]>

function Chip({ group, selected, onToggle }: { group: FilterGroup; selected: string[]; onToggle: (opt: string) => void }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)
  const n = selected.length
  return (
    <div className="chipf" ref={ref}>
      <button className={n ? 'on' : ''} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(o => !o)}>
        {group.label}{n > 0 && <span className="badge brand" style={{ marginLeft: 2 }}>{n}</span>}<ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="menu" role="group" aria-label={`Filtrar por ${group.label.toLowerCase()}`}>
          {group.options.map(o => <label key={o}><input type="checkbox" checked={selected.includes(o)} onChange={() => onToggle(o)} />{o}</label>)}
        </div>
      )}
    </div>
  )
}

/** Barra horizontal de filtros en chips desplegables + "Limpiar". */
export default function FilterBar({ groups, value, onChange }: { groups: FilterGroup[]; value: FilterState; onChange: (v: FilterState) => void }) {
  const total = Object.values(value).reduce((n, l) => n + l.length, 0)
  const toggle = (id: string, opt: string) => {
    const cur = value[id] ?? []
    onChange({ ...value, [id]: cur.includes(opt) ? cur.filter(x => x !== opt) : [...cur, opt] })
  }
  return (
    <div className="filters" role="toolbar" aria-label="Filtros">
      {groups.map(g => <Chip key={g.id} group={g} selected={value[g.id] ?? []} onToggle={o => toggle(g.id, o)} />)}
      {total > 0 && <button className="ghost small" onClick={() => onChange({})}><X size={14} aria-hidden="true" />Limpiar ({total})</button>}
    </div>
  )
}
