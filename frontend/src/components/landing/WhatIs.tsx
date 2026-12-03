import { BookOpen, ChartColumn, Users } from 'lucide-react'
import { WHAT_IS } from '../../content/landing'
import { useReveal } from './hooks'

const ICONS = { book: BookOpen, users: Users, chart: ChartColumn } as const

export default function WhatIs() {
  const r = useReveal<HTMLDivElement>()
  return (
    <section className="lsec" id="producto" aria-labelledby="what-h">
      <div className="lwrap">
        <div className="lhead"><p className="leyebrow">Qué es</p><h2 id="what-h" className="ltitle">Cursos = canales</h2><p className="lead">Como en tu herramienta de equipo favorita, pero para aprender: cada curso es un espacio con su conversación, sus tareas y su progreso.</p></div>
        <div ref={r.ref} className={`lcards ${r.className}`}>
          {WHAT_IS.map(w => { const I = ICONS[w.icon as keyof typeof ICONS]; return (
            <article key={w.title} className="lcard" data-tilt="5"><span className="licon"><I size={22} aria-hidden="true" /></span><h3>{w.title}</h3><p>{w.text}</p></article>
          ) })}
        </div>
      </div>
    </section>
  )
}
