/** Anillo de progreso (0–100). La cifra siempre acompaña al color. */
export default function ProgressRing({ value, size = 56, label }: { value: number; size?: number; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <span className="ring" role="img" aria-label={label ?? `Progreso ${v}%`} style={{ ['--p' as string]: v, ['--size' as string]: `${size}px` }}>
      <span aria-hidden="true">{v}%</span>
    </span>
  )
}

export function ProgressBar({ value, label, tone }: { value: number; label?: string; tone?: 'coral' }) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div className={`pbar${tone ? ' ' + tone : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label ?? 'Progreso'}>
      <span style={{ width: `${v}%` }} />
    </div>
  )
}
