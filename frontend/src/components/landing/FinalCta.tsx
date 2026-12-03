import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../content/landing'

export default function FinalCta() {
  return (
    <section className="lcta" aria-labelledby="cta-h">
      <div className="lwrap" style={{ textAlign: 'center' }}>
        <h2 id="cta-h" className="ltitle light">Empieza a aprender en equipo</h2>
        <p className="lead light">Crea tu espacio en un minuto. Sin instalar nada.</p>
        <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
          <Link className="btn accent lg" to={ROUTES.register}>Usar en la web</Link>
          <a className="btn lg" href="#descarga"><Download size={17} aria-hidden="true" />Descargar la app</a>
        </div>
      </div>
    </section>
  )
}
