import { useId } from 'react'

/** Gráfico de barras vertical simple (accesible: lleva una tabla de datos equivalente para lectores de pantalla). */
export function BarChart({ data, label, max, unit = '' }: { data: { label: string; value: number; tone?: string }[]; label: string; max?: number; unit?: string }) {
  const top = max ?? Math.max(1, ...data.map(d => d.value))
  return (
    <figure className="chart" aria-label={label}>
      <div className="chart-bars" role="img" aria-label={`${label}: ${data.map(d => `${d.label} ${d.value}${unit}`).join(', ')}`}>
        {data.map(d => (
          <div key={d.label} className="chart-col">
            <span className="chart-val">{d.value}{unit}</span>
            <span className="chart-track"><i style={{ height: `${Math.max(2, (d.value / top) * 100)}%`, background: d.tone ?? 'var(--primary)' }} /></span>
            <span className="chart-lab">{d.label}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}

/** Barras horizontales (una por categoría, con su valor a la derecha). */
export function HBars({ data, unit = '%', label, max }: { data: { label: string; value: number | null; color?: string }[]; unit?: string; label: string; max?: number }) {
  return (
    <ul className="hbars" aria-label={label}>
      {data.map(d => (
        <li key={d.label}>
          <span className="hb-lab" title={d.label}>{d.label}</span>
          <span className="hb-track" aria-hidden="true"><i style={{ width: `${max ? Math.min(100, ((d.value ?? 0) / max) * 100) : (d.value ?? 0)}%`, background: d.color ?? 'var(--primary)' }} /></span>
          <span className="hb-val">{d.value === null ? '—' : `${d.value}${unit}`}</span>
        </li>
      ))}
    </ul>
  )
}

/** Línea con área suave para una serie (por ejemplo, la evolución de las notas). */
export function LineChart({ points, label, height = 150 }: { points: { x: string; y: number }[]; label: string; height?: number }) {
  const gid = useId()
  const w = 520, pad = 24
  if (points.length < 2) return <p className="muted" style={{ padding: 12 }}>Aún no hay datos suficientes para dibujar la evolución.</p>
  const xs = (i: number) => pad + (i * (w - 2 * pad)) / (points.length - 1)
  const ys = (v: number) => height - pad - (Math.max(0, Math.min(100, v)) / 100) * (height - 2 * pad)
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xs(i).toFixed(1)},${ys(p.y).toFixed(1)}`).join(' ')
  const area = `${line} L${xs(points.length - 1).toFixed(1)},${height - pad} L${xs(0).toFixed(1)},${height - pad} Z`
  return (
    <figure className="chart line" aria-label={label}>
      <svg viewBox={`0 0 ${w} ${height}`} role="img" aria-label={`${label}: ${points.map(p => `${p.x} ${p.y}%`).join(', ')}`} preserveAspectRatio="none">
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity="0.22" /><stop offset="1" stopColor="var(--primary)" stopOpacity="0" /></linearGradient></defs>
        {[0, 50, 100].map(g => <line key={g} x1={pad} x2={w - pad} y1={ys(g)} y2={ys(g)} className="grid-line" />)}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {points.map((p, i) => <circle key={i} cx={xs(i)} cy={ys(p.y)} r="3.4" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
        {[0, 50, 100].map(g => <text key={g} x={2} y={ys(g) + 4} className="axis-text">{g}</text>)}
      </svg>
      <figcaption className="chart-x">{points.map(p => <span key={p.x}>{p.x}</span>)}</figcaption>
    </figure>
  )
}

/** Anillo de porcentaje con texto central. */
export function Donut({ value, label, size = 96 }: { value: number; label: string; size?: number }) {
  const r = 38, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, value)) / 100)
  return (
    <div className="donut" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${value}%`}>
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={r} className="donut-track" /><circle cx="50" cy="50" r={r} className="donut-fill" strokeDasharray={c} strokeDashoffset={off} transform="rotate(-90 50 50)" /></svg>
      <span className="donut-text">{value}%</span>
    </div>
  )
}
