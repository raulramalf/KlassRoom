import { useState } from 'react'
import { ChevronDown, Keyboard } from 'lucide-react'
import { FAQ } from '../content/landing'
import { usePageTitle } from '../lib/title'
import { Panel } from '../components/kit'
import { PageHeader } from '../components/PageHeader'

const SHORTCUTS: [string, string][] = [['Buscar', 'Ctrl K'], ['Ir al panel', 'G luego H'], ['Ir a Mis clases', 'G luego L'], ['Ir a Tareas', 'G luego T'], ['Ir a Mensajes', 'G luego M'], ['Contraer la barra lateral', 'Ctrl \\'], ['Cerrar paneles y menús', 'Esc']]

/** Centro de ayuda: preguntas frecuentes y atajos de teclado. */
export default function HelpPage() {
  usePageTitle('Ayuda')
  const [open, setOpen] = useState<number | null>(0)
  return (
    <>
      <PageHeader crumbs={[{ label: 'Panel', to: '/' }, { label: 'Centro de ayuda' }]} title="Centro de ayuda" description="Respuestas rápidas y atajos para moverte más deprisa." />
      <div className="dash-grid">
        <div className="span-8"><Panel title="Preguntas frecuentes" flush>
          {FAQ.map((f, i) => (
            <div key={f.q} className="faq-item">
              <h3><button className="acc-btn" aria-expanded={open === i} aria-controls={`help-${i}`} onClick={() => setOpen(open === i ? null : i)}>{f.q}<ChevronDown size={16} aria-hidden="true" /></button></h3>
              {open === i && <div id={`help-${i}`} className="acc-panel" style={{ padding: '4px 20px 16px' }}><p className="muted">{f.a}</p></div>}
            </div>
          ))}
        </Panel></div>
        <div className="span-4"><Panel title="Atajos de teclado" action={<Keyboard size={16} aria-hidden="true" />}>
          <div>{SHORTCUTS.map(([label, keys]) => <div key={label} className="shortcut"><span>{label}</span><kbd>{keys}</kbd></div>)}</div>
        </Panel></div>
      </div>
    </>
  )
}
