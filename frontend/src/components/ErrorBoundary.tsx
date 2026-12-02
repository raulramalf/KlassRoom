import { Component, type ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'

interface State { failed: boolean }

/** Evita la pantalla en blanco: si una pantalla falla, se muestra un aviso con opción de recargar. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }
  static getDerivedStateFromError(): State { return { failed: true } }
  componentDidCatch(error: unknown) { console.error('Error de interfaz', error) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="crash" role="alert">
        <TriangleAlert size={36} />
        <h1>Algo ha fallado</h1>
        <p className="muted">Ha ocurrido un error inesperado en esta pantalla. Tus datos no se han perdido.</p>
        <button className="primary" onClick={() => location.reload()}>Recargar</button>
      </div>
    )
  }
}
