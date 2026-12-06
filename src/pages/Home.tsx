import { useMemo } from 'react'
import { SECTIONS } from '../types'
import { useStore } from '../lib/store'
import { QUESTION_BY_ID } from '../data'
import { bySection, streak, todayCount } from '../lib/stats'
import { href, navigate } from '../lib/router'
import { isStorageOk } from '../lib/storage'
import { useHotkeys } from '../lib/useHotkeys'
import { SectionCard } from '../components/SectionCard'
import { ProgressBar } from '../components/ProgressBar'

export function Home() {
  const { state, pool } = useStore()
  const stats = useMemo(() => bySection(state.attempts, QUESTION_BY_ID), [state.attempts])
  const seen = useMemo(() => {
    const ids = new Set(state.attempts.map((a) => a.questionId))
    const out: Record<string, number> = {}
    for (const q of pool) if (ids.has(q.id)) out[q.section] = (out[q.section] ?? 0) + 1
    return out
  }, [state.attempts, pool])
  const today = todayCount(state.attempts)
  const days = streak(state.attempts)
  const reviewCount = Object.keys(state.review).length
  const last = state.last

  const continueLast = () => {
    if (last?.mode === 'repaso' && reviewCount > 0) navigate('repaso')
    else navigate('practica', { section: last?.section, topic: last?.topic })
  }

  useHotkeys((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      continueLast()
      return
    }
    const k = e.key.toLowerCase()
    if (k >= '1' && k <= '5') navigate('practica', { section: SECTIONS[Number(k) - 1].id })
    else if (k === 's') navigate('simulacro')
    else if (k === 'r') navigate('repaso')
    else if (k === 'd') navigate('debilidades')
    else if (k === 'm') navigate('practica')
  })

  const lastLabel =
    last?.mode === 'repaso'
      ? 'Repaso de errores'
      : last?.section
        ? `${SECTIONS.find((s) => s.id === last.section)?.short}${last.topic ? ` · ${last.topic}` : ''}`
        : 'Práctica mixta'

  return (
    <div className="flex flex-col gap-6 py-2">
      {!isStorageOk() && (
        <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
          No se puede guardar en este navegador (localStorage bloqueado). Tu progreso vive solo en esta pestaña.
        </p>
      )}

      <button
        type="button"
        onClick={continueLast}
        className="flex flex-col items-start rounded-2xl bg-indigo-600 px-6 py-5 text-left text-white shadow-lg transition hover:bg-indigo-700"
      >
        <span className="text-xl font-bold">
          Continuar donde me quedé <kbd className="ml-1 text-sm font-normal opacity-70">Enter</kbd>
        </span>
        <span className="text-indigo-100">{lastLabel}</span>
      </button>

      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between text-sm">
          <span>
            Hoy: <b>{today}</b>/{state.settings.dailyGoal} preguntas {today >= state.settings.dailyGoal && '✅'}
          </span>
          <span>🔥 Racha: <b>{days}</b> {days === 1 ? 'día' : 'días'}</span>
        </div>
        <ProgressBar value={today} max={state.settings.dailyGoal} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {SECTIONS.map((s, i) => (
          <SectionCard
            key={s.id}
            section={s.id}
            name={s.short}
            pct={stats[s.id].pct}
            answered={seen[s.id] ?? 0}
            available={pool.filter((q) => q.section === s.id).length}
            hotkey={i + 1}
          />
        ))}
        <a
          href={href('practica')}
          className="flex flex-col justify-center gap-1 rounded-2xl border border-dashed border-slate-300 p-4 text-center hover:border-indigo-400 dark:border-slate-700"
        >
          <span className="font-semibold">Mixta</span>
          <span className="text-sm text-slate-500">todas las secciones</span>
          <kbd className="mx-auto rounded border border-slate-300 px-1.5 text-xs text-slate-500 dark:border-slate-700">M</kbd>
        </a>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ModeLink to="simulacro" k="S" title="Simulacro" sub="Cronometrado, por bloques" />
        <ModeLink to="repaso" k="R" title="Repaso de errores" sub={`${reviewCount} pendiente${reviewCount === 1 ? '' : 's'}`} />
        <ModeLink to="debilidades" k="D" title="Debilidades" sub="% por tema" />
      </div>
    </div>
  )
}

function ModeLink({ to, k, title, sub }: { to: string; k: string; title: string; sub: string }) {
  return (
    <a
      href={href(to)}
      className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
    >
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="text-sm text-slate-500">{sub}</span>
      </span>
      <kbd className="rounded border border-slate-300 px-1.5 text-xs text-slate-500 dark:border-slate-700">{k}</kbd>
    </a>
  )
}
