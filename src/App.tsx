import type { Section } from './types'
import { SECTIONS } from './types'
import { StoreProvider } from './lib/store'
import { href, useRoute } from './lib/router'
import { Home } from './pages/Home'
import { Practice } from './pages/Practice'
import { Review } from './pages/Review'
import { Simulacro } from './pages/Simulacro'
import { Weakness } from './pages/Weakness'
import { Formulario } from './pages/Formulario'
import { Settings } from './pages/Settings'

function Page() {
  const { path, params } = useRoute()
  const sec = params.get('section')
  const section = SECTIONS.some((s) => s.id === sec) ? (sec as Section) : undefined
  const topic = params.get('topic') ?? undefined
  switch (path) {
    case 'practica':
      return <Practice key={`${section}-${topic}`} mode="practica" section={section} topic={topic} />
    case 'repaso':
      return <Review />
    case 'simulacro':
      return <Simulacro />
    case 'debilidades':
      return <Weakness />
    case 'formulario':
      return <Formulario />
    case 'ajustes':
      return <Settings />
    default:
      return <Home />
  }
}

export default function App() {
  return (
    <StoreProvider>
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4">
        <header className="flex items-center justify-between py-3">
          <a href={href('')} className="text-lg font-extrabold tracking-tight">
            PAEP<span className="text-indigo-600">Trainer</span>
          </a>
          <nav className="flex gap-3 text-sm text-slate-500">
            <a href={href('debilidades')} className="hover:text-indigo-600">
              Debilidades
            </a>
            <a href={href('formulario')} className="hover:text-indigo-600">
              Formulario
            </a>
            <a href={href('ajustes')} className="hover:text-indigo-600">
              Ajustes
            </a>
          </nav>
        </header>
        <main className="flex-1">
          <Page />
        </main>
      </div>
    </StoreProvider>
  )
}
