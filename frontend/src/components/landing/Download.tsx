import { useEffect, useState } from 'react'
import { Download as DownloadIcon } from 'lucide-react'
import { APP_VERSION, DOWNLOADS, type OS } from '../../content/landing'
import { detectOS } from './hooks'

export default function Download() {
  const [os, setOs] = useState<OS | 'other'>('other')
  useEffect(() => setOs(detectOS()), [])
  const main = DOWNLOADS.find(d => d.os === os) ?? DOWNLOADS[0]!
  const others = DOWNLOADS.filter(d => d.os !== main.os)
  return (
    <section className="lband" id="descarga" aria-labelledby="dl-h">
      <div className="lwrap dl">
        <div>
          <p className="leyebrow light">App de escritorio</p>
          <h2 id="dl-h" className="ltitle light">Descarga KlassRoom</h2>
          <p className="lead light">{os === 'other' ? 'Elige tu sistema operativo.' : `Hemos detectado ${main.name}.`} Versión {APP_VERSION} · {main.size}</p>
          <p className="small-print">{main.requirements}</p>
        </div>
        <div className="dl-actions">
          {main.href ? <a className="btn accent lg" href={main.href}><DownloadIcon size={18} aria-hidden="true" />Descargar para {main.name}</a>
            : <button className="btn lg" disabled aria-describedby="dl-note"><DownloadIcon size={18} aria-hidden="true" />Descargar para {main.name} · Próximamente</button>}
          <p id="dl-note" className="small-print">El instalador aún se está preparando. Mientras tanto, usa la web.</p>
          <p className="small-print">También: {others.map((o, i) => <span key={o.os}>{i > 0 && ' · '}{o.href ? <a href={o.href}>{o.name}</a> : <span>{o.name} (próximamente)</span>}</span>)}</p>
        </div>
      </div>
    </section>
  )
}
