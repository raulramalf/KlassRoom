import { useState } from 'react'
import { BookOpen, Check, ChevronDown, CircleHelp, Lock, PlayCircle } from 'lucide-react'

export interface Lesson { title: string; kind: 'video' | 'lectura' | 'quiz'; duration: string; state: 'done' | 'current' | 'locked' | 'open' }
export interface Module { title: string; lessons: Lesson[] }

const ICON = { video: PlayCircle, lectura: BookOpen, quiz: CircleHelp } as const
const STATE_LABEL: Record<Lesson['state'], string> = { done: 'Completada', current: 'Lección actual', locked: 'Bloqueada', open: 'Disponible' }

/** Temario por módulos (acordeón accesible): lección con icono, duración y estado. */
export default function CurriculumAccordion({ modules }: { modules: Module[] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div>
      {modules.map((m, i) => {
        const isOpen = open === i
        const done = m.lessons.filter(l => l.state === 'done').length
        return (
          <section key={m.title} className="acc">
            <h3><button className="acc-btn" aria-expanded={isOpen} aria-controls={`mod-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
              <span>{m.title} <span className="faint" style={{ fontWeight: 500 }}>· {done}/{m.lessons.length} lecciones</span></span><ChevronDown size={16} aria-hidden="true" />
            </button></h3>
            {isOpen && (
              <ul id={`mod-${i}`} className="acc-panel" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {m.lessons.map(l => {
                  const Icon = ICON[l.kind]
                  return (
                    <li key={l.title} className={`lesson ${l.state}`}>
                      <span className="state" aria-hidden="true">{l.state === 'done' ? <Check size={12} /> : l.state === 'locked' ? <Lock size={11} style={{ color: 'var(--faint)' }} /> : null}</span>
                      <Icon size={16} aria-hidden="true" style={{ color: 'var(--faint)' }} />
                      <span className="grow">{l.title}<span className="sr-only"> — {STATE_LABEL[l.state]}</span></span>
                      <span className="faint" style={{ fontSize: 12.5 }}>{l.duration}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
