import { useMemo } from 'react'
import { SECTIONS } from '../types'
import { useStore } from '../lib/store'
import { QUESTION_BY_ID } from '../data'
import { bySection, daysUntil, streak, todayCount } from '../lib/stats'
import { todayPlan } from '../lib/plan'
import { href, navigate } from '../lib/router'
import { isStorageOk } from '../lib/storage'
import { useHotkeys } from '../lib/useHotkeys'
import { SectionCard } from '../components/SectionCard'

const fmtExamDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function Home() {
  const { state, pool } = useStore()
  const stats = useMemo(() => bySection(state.attempts, QUESTION_BY_ID), [state.attempts])
  const { seen, available } = useMemo(() => {
    const ids = new Set(state.attempts.map((a) => a.questionId))
    const seen: Record<string, number> = {}
    const available: Record<string, number> = {}
    for (const q of pool) {
      available[q.section] = (available[q.section] ?? 0) + 1
      if (ids.has(q.id)) seen[q.section] = (seen[q.section] ?? 0) + 1
    }
    return { seen, available }
  }, [state.attempts, pool])
  const plan = useMemo(() => todayPlan(state, pool, QUESTION_BY_ID), [state, pool])
  const today = todayCount(state.attempts)
  const days = streak(state.attempts)
  const left = daysUntil(state.settings.examDate)
  const goal = state.settings.dailyGoal
  const reviewCount = Object.keys(state.review).filter((id) => QUESTION_BY_ID.has(id)).length
  const last = state.last
  const isNew = state.attempts.length === 0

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
    else if (k === 'p') navigate('progreso')
    else if (k === 'g') navigate('guia')
    else if (k === 'a') navigate('aprende')
  })

  const lastLabel = isNew
    ? 'Práctica mixta · empieza por aquí'
    : last?.mode === 'repaso'
      ? 'Repaso de errores'
      : last?.section
        ? `${SECTIONS.find((s) => s.id === last.section)?.short}${last.topic ? ` · ${last.topic}` : ''}`
        : 'Práctica mixta'

  return (
    <div className="flex flex-col gap-5 py-1">
      {!isStorageOk() && (
        <p role="alert" className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
          No se puede guardar en este navegador (almacenamiento bloqueado). Tu progreso vive solo mientras la app esté abierta.
        </p>
      )}

      <section className="flex flex-col gap-3 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-lg">
        {Number.isFinite(left) && left >= 0 ? (
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm text-indigo-100">{left === 0 ? '¡Hoy es el examen!' : left === 1 ? 'La PAEP es mañana' : 'Faltan para la PAEP'}</p>
              <p className="text-sm text-indigo-100 first-letter:uppercase">{fmtExamDate(state.settings.examDate)}</p>
            </div>
            {left > 1 && (
              <p className="text-right leading-none">
                <span className="text-5xl font-extrabold tabular-nums">{left}</span>
                <span className="ml-1 text-lg">días</span>
              </p>
            )}
            {left <= 1 && <p className="text-4xl">{left === 0 ? '🎯' : '🍀'}</p>}
          </div>
        ) : (
          <p className="text-sm text-indigo-100">Configura la fecha de tu examen en Ajustes.</p>
        )}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-sm">
            <span>
              Hoy: <b className="tabular-nums">{today}</b>/{goal} preguntas {today >= goal && '✅'}
            </span>
            <span>
              🔥 <b>{days}</b> {days === 1 ? 'día' : 'días'} seguidos
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white transition-[width] duration-300" style={{ width: `${Math.min(100, (today / goal) * 100)}%` }} />
          </div>
        </div>
        <button
          type="button"
          onClick={continueLast}
          className="mt-1 flex items-center justify-between rounded-xl bg-white px-4 py-3.5 text-left text-indigo-700 shadow transition active:scale-[0.98]"
        >
          <span>
            <span className="block font-bold">{isNew ? 'Empezar a practicar' : 'Continuar donde me quedé'}</span>
            <span className="text-sm text-indigo-500">{lastLabel}</span>
          </span>
          <span className="text-2xl" aria-hidden="true">
            ›
          </span>
          <kbd className="hk sr-only">Enter</kbd>
        </button>
      </section>

      {plan.length > 0 && (
        <section aria-labelledby="plan-h" className="flex flex-col gap-2">
          <h2 id="plan-h" className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
            Plan de hoy
          </h2>
          <ul className="flex flex-col gap-2">
            {plan.map((p) => (
              <li key={p.id}>
                <a
                  href={p.to}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="text-2xl" aria-hidden="true">
                    {p.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{p.title}</span>
                    <span className="block truncate text-sm text-slate-500">{p.sub}</span>
                  </span>
                  <span className="text-xl text-slate-400" aria-hidden="true">
                    ›
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="sec-h" className="flex flex-col gap-2">
        <h2 id="sec-h" className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Practicar por sección
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SECTIONS.map((s, i) => (
            <SectionCard
              key={s.id}
              section={s.id}
              name={s.short}
              pct={stats[s.id].pct}
              answered={seen[s.id] ?? 0}
              available={available[s.id] ?? 0}
              hotkey={i + 1}
            />
          ))}
          <a
            href={href('practica')}
            className="flex flex-col justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center transition active:scale-[0.98] dark:border-slate-700"
          >
            <span className="text-2xl" aria-hidden="true">
              🎲
            </span>
            <span className="font-semibold">Mixta</span>
            <span className="text-sm text-slate-500">todas las secciones</span>
            <kbd className="hk mx-auto rounded border border-slate-300 px-1.5 text-xs text-slate-500 dark:border-slate-700">M</kbd>
          </a>
        </div>
      </section>

      <section aria-labelledby="modes-h" className="flex flex-col gap-2 pb-2">
        <h2 id="modes-h" className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          Modos
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ModeLink to="aprende" k="A" icon="🧠" title="Aprende fácil · Cuantitativo" sub="Cada fórmula explicada, con los ejercicios resueltos" />
          <ModeLink to="simulacro" k="S" icon="⏱️" title="Simulacro" sub="Cronometrado, por bloques" />
          <ModeLink to="repaso" k="R" icon="🔁" title="Repaso de errores" sub={reviewCount ? `${reviewCount} pendiente${reviewCount === 1 ? '' : 's'}` : 'Nada pendiente 🎉'} />
          <ModeLink to="errores" icon="📖" title="Leer mis errores" sub="Respuestas y explicaciones, sin contestar" />
          <ModeLink to="debilidades" k="D" icon="📉" title="Debilidades" sub="% de aciertos por tema" />
          <ModeLink to="guia" k="G" icon="🏫" title="Guía oficial PAEP 2026" sub="Simulador oficial, estructura, ensayo y recomendaciones" />
        </div>
      </section>
    </div>
  )
}

function ModeLink({ to, k, icon, title, sub }: { to: string; k?: string; icon: string; title: string; sub: string }) {
  return (
    <a
      href={href(to)}
      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
    >
      <span className="text-2xl" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block truncate text-sm text-slate-500">{sub}</span>
      </span>
      {k && <kbd className="hk rounded border border-slate-300 px-1.5 text-xs text-slate-500 dark:border-slate-700">{k}</kbd>}
    </a>
  )
}
