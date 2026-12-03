import { TOUR } from '../../content/landing'
import { useReveal } from './hooks'
import WorkspaceMockup from './WorkspaceMockup'

function Block({ t, flip }: { t: typeof TOUR[number]; flip: boolean }) {
  const r = useReveal<HTMLDivElement>()
  return (
    <div ref={r.ref} className={`tour ${flip ? 'flip' : ''} ${r.className}`} id={t.id}>
      <div className="tour-copy"><h3 className="ltitle sm">{t.title}</h3><p className="lead">{t.text}</p></div>
      <div className="tour-art"><WorkspaceMockup variant={t.variant} /></div>
    </div>
  )
}

export default function Tour() {
  return (
    <section className="lsec tint-sec" id="como-funciona" aria-labelledby="tour-h">
      <div className="lwrap">
        <div className="lhead"><p className="leyebrow">Cómo funciona</p><h2 id="tour-h" className="ltitle">Un tour rápido</h2></div>
        {TOUR.map((t, i) => <Block key={t.id} t={t} flip={i % 2 === 1} />)}
      </div>
    </section>
  )
}
