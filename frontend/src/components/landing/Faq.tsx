import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { FAQ } from '../../content/landing'

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section className="lsec" id="faq" aria-labelledby="faq-h">
      <div className="lwrap" style={{ maxWidth: 820 }}>
        <div className="lhead"><p className="leyebrow">FAQ</p><h2 id="faq-h" className="ltitle">Preguntas frecuentes</h2></div>
        {FAQ.map((f, i) => (
          <div key={f.q} className="acc">
            <h3><button className="acc-btn" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>{f.q}<ChevronDown size={16} aria-hidden="true" /></button></h3>
            {open === i && <div id={`faq-${i}`} className="acc-panel" style={{ padding: '12px 16px' }}><p>{f.a}</p></div>}
          </div>
        ))}
      </div>
    </section>
  )
}
