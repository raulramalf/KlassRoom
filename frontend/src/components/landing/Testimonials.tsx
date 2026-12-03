import { CHAT_EXAMPLES } from '../../content/landing'
import { Avatar, ExampleTag } from '../ui'

/** No hay opiniones de clientes: se muestra una conversación de ejemplo con el aspecto real de un mensaje. */
export default function Testimonials() {
  return (
    <section className="lsec" aria-labelledby="ts-h">
      <div className="lwrap">
        <div className="lhead"><p className="leyebrow">Así suena una clase</p><h2 id="ts-h" className="ltitle">Dudas que se resuelven en comunidad</h2><p className="lead"><ExampleTag>Conversación de ejemplo</ExampleTag></p></div>
        <div className="lcards">
          {CHAT_EXAMPLES.map(m => (
            <figure key={m.author} className="lcard msg" style={{ margin: 0 }}>
              <div className="row nowrap"><Avatar name={m.author} size="lg" /><div><strong>{m.author}</strong> <small className="faint">{m.time}</small></div></div>
              <blockquote style={{ margin: '8px 0', padding: 0 }}>{m.text}</blockquote>
              <div className="reacts">{m.reactions.map(r => <span key={r} className="react btn" style={{ cursor: 'default' }}>{r}</span>)}</div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
