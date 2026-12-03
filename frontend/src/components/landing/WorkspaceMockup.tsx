import { Flame, Hash, MessageSquare, Star } from 'lucide-react'

type Variant = 'full' | 'thread' | 'progress'

const channels = ['álgebra-desde-cero', 'historia-contemporánea', 'lengua-y-escritura', 'club-de-lectura']

/** Maqueta de la interfaz hecha en HTML/CSS con datos de ejemplo (decorativa: no es una captura real). */
export default function WorkspaceMockup({ variant = 'full', floating = false }: { variant?: Variant; floating?: boolean }) {
  return (
    <div className="mock-wrap">
    {floating && <><div className="reticle" aria-hidden="true" /><div className="mock-shadow" aria-hidden="true" /></>}
    <div className="mock" role="img" aria-label="Maqueta de la interfaz de KlassRoom con datos de ejemplo: barra lateral con cursos, conversación y panel de hilo">
      {floating && <div className="scan" aria-hidden="true" />}
      <div className="mock-bar" aria-hidden="true"><i /><i /><i /><span>KlassRoom</span></div>
      <div className={`mock-body v-${variant}`} aria-hidden="true">
        <div className="mock-rail"><b>K</b><i /><i /></div>
        <div className="mock-side">
          <strong>KlassRoom</strong>
          <small>Mis cursos</small>
          {channels.map((c, i) => <span key={c} className={i === 0 ? 'on' : i === 2 ? 'bold' : ''}><Hash size={11} />{c}{i === 2 && <em>2</em>}</span>)}
          <small>Mensajes</small>
          <span><i className="pres" />Profe Elena</span><span className="bold"><i className="pres" />Lucía Marín<em>1</em></span>
        </div>
        <div className="mock-main">
          {variant === 'progress' ? (
            <div className="mock-progress">
              <h4>Hola, Ana</h4>
              <div className="mock-card wide"><b>Continúa: Ecuaciones lineales</b><div className="bar"><i style={{ width: '64%' }} /></div><small>64 % de la ruta dominada</small></div>
              <div className="mock-grid">
                <div className="mock-card"><b>Álgebra</b><div className="ringm"><span>82%</span></div></div>
                <div className="mock-card"><b>Historia</b><div className="ringm r2"><span>47%</span></div></div>
                <div className="mock-card"><b>Lengua</b><div className="ringm r3"><span>93%</span></div></div>
              </div>
            </div>
          ) : (
            <>
              <div className="mock-head"><Hash size={13} /><b>álgebra-desde-cero</b><small>1.280 miembros · 42 en línea</small></div>
              <div className="mock-msg"><span className="av a1">E</span><div><b>Elena <small>09:12</small></b><p>Bienvenidos al módulo 2. Preguntad aquí lo que no quede claro.</p><span className="re">👍 12</span><span className="re">🎉 4</span></div></div>
              <div className="mock-msg"><span className="av a2">L</span><div><b>Lucía <small>09:30</small></b><p>¿Por qué cambia el signo al pasar restando?</p></div></div>
              <div className="mock-msg hl"><span className="av a3">P</span><div><b>Pablo <small>09:41</small></b><p><u>@Lucía</u> porque aplicas la operación inversa en ambos miembros.</p><span className="re">✅ 3</span></div></div>
              <div className="mock-comp">Escribe en #álgebra-desde-cero</div>
            </>
          )}
        </div>
        {variant !== 'progress' && (
          <div className="mock-thread">
            <b>Hilo</b>
            <div className="mock-msg"><span className="av a3">P</span><div><b>Pablo</b><p>Ejemplo: x + 3 = 7 → x = 7 − 3.</p></div></div>
            <div className="mock-msg"><span className="av a2">L</span><div><b>Lucía</b><p>¡Ahora lo veo, gracias!</p></div></div>
          </div>
        )}
      </div>
    </div>
      {floating && (
        <>
          <div className="anchor a1" aria-hidden="true"><i /><span>Canales</span></div>
          <div className="anchor a2" aria-hidden="true"><i /><span>Hilos</span></div>
          <div className="float f1" aria-hidden="true"><b>Racha</b><span><Flame size={13} /> 5 días</span><div className="bar"><i style={{ width: '70%' }} /></div></div>
          <div className="float f2" aria-hidden="true"><MessageSquare size={13} /> <b>@Lucía</b> te ha mencionado</div>
          <div className="float f3" aria-hidden="true"><Star size={13} /> Insignia: Pregunta clave</div>
        </>
      )}
    </div>
  )
}
