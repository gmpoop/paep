import { useEffect, useState } from 'react'
import type { Section } from './types'
import { SECTIONS } from './types'
import { StoreProvider, useStore } from './lib/store'
import { href, useRoute } from './lib/router'
import { QUESTION_BY_ID } from './data'
import { Home } from './pages/Home'
import { Practice } from './pages/Practice'
import { Review } from './pages/Review'
import { Simulacro } from './pages/Simulacro'
import { Weakness } from './pages/Weakness'
import { Formulario } from './pages/Formulario'
import { Guia } from './pages/Guia'
import { Aprende } from './pages/Aprende'
import { Settings } from './pages/Settings'
import { Progress } from './pages/Progress'
import { Errors } from './pages/Errors'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Icon, type IconName } from './components/Icon'

/** Pantallas de estudio a pantalla completa (sin barra inferior). */
const FOCUS = new Set(['practica', 'repaso', 'simulacro'])

function Page({ path, params }: { path: string; params: URLSearchParams }) {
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
    case 'progreso':
      return <Progress />
    case 'errores':
      return <Errors />
    case 'formulario':
      return <Formulario />
    case 'aprende':
      return <Aprende key={params.get('tema') ?? ''} tema={params.get('tema') ?? undefined} />
    case 'guia':
      return <Guia />
    case 'ajustes':
      return <Settings />
    default:
      return <Home />
  }
}

function BottomNav({ path }: { path: string }) {
  const { state } = useStore()
  const reviewN = Object.keys(state.review).filter((id) => QUESTION_BY_ID.has(id)).length
  const tabs: { to: string; label: string; icon: IconName; badge?: number; also?: string[] }[] = [
    { to: '', label: 'Inicio', icon: 'home' },
    { to: 'errores', label: 'Errores', icon: 'repeat', badge: reviewN },
    { to: 'progreso', label: 'Progreso', icon: 'chart', also: ['debilidades'] },
    { to: 'guia', label: 'Guía', icon: 'info' },
    { to: 'formulario', label: 'Formulario', icon: 'book', also: ['aprende'] },
    { to: 'ajustes', label: 'Ajustes', icon: 'gear' },
  ]
  return (
    <nav
      aria-label="Navegación principal"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/90 backdrop-blur-lg dark:border-slate-800 dark:bg-slate-900/90"
    >
      <ul className="mx-auto flex max-w-3xl">
        {tabs.map((t) => {
          const active = path === t.to || t.also?.includes(path)
          return (
            <li key={t.to} className="flex-1">
              <a
                href={href(t.to)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[0.68rem] font-medium ${
                  active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon name={t.icon} className="h-6 w-6" />
                {t.label}
                {!!t.badge && (
                  <span className="absolute top-1 left-1/2 ml-2 min-w-[1.1rem] rounded-full bg-rose-500 px-1 text-center text-[0.65rem] leading-[1.1rem] font-bold text-white">
                    {t.badge > 99 ? '99+' : t.badge}
                  </span>
                )}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function UpdateBanner() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => setShow(true)
    window.addEventListener('paep:update', on)
    return () => window.removeEventListener('paep:update', on)
  }, [])
  if (!show) return null
  return (
    <div role="status" className="anim-slide fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl dark:bg-slate-700">
      <span>Hay una versión nueva de la app.</span>
      <button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-indigo-500 px-3 py-1.5 font-semibold">
        Actualizar
      </button>
    </div>
  )
}

function Shell() {
  const { path, params } = useRoute()
  const focus = FOCUS.has(path)
  useEffect(() => {
    if (!focus) window.scrollTo({ top: 0 })
  }, [path, focus])
  return (
    <div className={`pt-safe mx-auto flex min-h-dvh max-w-3xl flex-col px-4 ${focus ? 'pb-safe' : 'pb-nav'}`}>
      <header className="flex items-center justify-between py-3">
        <a href={href('')} className="text-lg font-extrabold tracking-tight" aria-label="PAEP Trainer, inicio">
          PAEP<span className="text-indigo-600 dark:text-indigo-400">Trainer</span>
        </a>
        {focus && (
          <a
            href={href('')}
            aria-label="Salir al inicio"
            className="-mr-2 rounded-full p-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <Icon name="x" className="h-6 w-6" />
          </a>
        )}
      </header>
      <main className="flex-1">
        <ErrorBoundary key={path}>
          <Page path={path} params={params} />
        </ErrorBoundary>
      </main>
      {!focus && <BottomNav path={path} />}
      <UpdateBanner />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
