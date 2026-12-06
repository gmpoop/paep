import { Component, type ReactNode } from 'react'

/** Si algo falla al dibujar, ofrece volver al inicio sin perder el progreso guardado. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-xl font-semibold">Algo salió mal en esta pantalla 😕</p>
        <p className="text-slate-500">Tu progreso está guardado.</p>
        <button
          type="button"
          className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white"
          onClick={() => {
            window.location.hash = '/'
            window.location.reload()
          }}
        >
          Volver al inicio
        </button>
        <p className="max-w-sm text-xs text-slate-400">{this.state.error.message}</p>
      </div>
    )
  }
}
