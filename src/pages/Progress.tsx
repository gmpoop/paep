import { useMemo, useState } from 'react'
import { SECTIONS } from '../types'
import { useStore } from '../lib/store'
import { QUESTION_BY_ID } from '../data'
import { avgMsBySection, bySection, dailySeries, fmtDuration, fmtTime, overall, recentRate } from '../lib/stats'
import { href, navigate } from '../lib/router'
import { useHotkeys } from '../lib/useHotkeys'

const pctColor = (pct: number, n: number) =>
  !n ? 'text-slate-400' : pct >= 75 ? 'text-emerald-600 dark:text-emerald-400' : pct >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'

export function Progress() {
  const { state, pool } = useStore()
  useHotkeys((e) => {
    if (e.key === 'Escape') navigate('')
  })
  const all = useMemo(() => overall(state.attempts), [state.attempts])
  const recent = useMemo(() => recentRate(state.attempts, 50), [state.attempts])
  const sec = useMemo(() => bySection(state.attempts, QUESTION_BY_ID), [state.attempts])
  const secMs = useMemo(() => avgMsBySection(state.attempts, QUESTION_BY_ID), [state.attempts])
  const days = useMemo(() => dailySeries(state.attempts, 14), [state.attempts])
  const totalMs = state.attempts.reduce((s, a) => s + a.ms, 0)
  const coverage = useMemo(() => {
    const ids = new Set(state.attempts.map((a) => a.questionId))
    return pool.length ? Math.round((pool.filter((q) => ids.has(q.id)).length / pool.length) * 100) : 0
  }, [state.attempts, pool])

  if (state.attempts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-5xl">📊</p>
        <p className="text-xl font-semibold">Aún no hay datos</p>
        <p className="text-slate-500">Contesta algunas preguntas y aquí verás tu avance.</p>
        <a href={href('practica')} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">
          Empezar a practicar
        </a>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 pb-6">
      <h1 className="text-2xl font-bold">Tu progreso</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Aciertos (todo)" value={`${all.pct}%`} cls={pctColor(all.pct, all.total)} />
        <Tile label="Últimas 50" value={`${recent.pct}%`} cls={pctColor(recent.pct, recent.total)} hint={trend(recent.pct, all.pct)} />
        <Tile label="Contestadas" value={String(all.total)} hint={`${all.distinct} distintas · ${coverage}% del banco`} />
        <Tile label="Tiempo / pregunta" value={fmtTime(all.avgMs)} hint={`${fmtDuration(totalMs)} en total`} />
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Preguntas por día (últimas 2 semanas)</h2>
        <DayBars days={days} goal={state.settings.dailyGoal} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Por sección</h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-500 dark:bg-slate-900">
              <tr>
                <th className="px-3 py-2">Sección</th>
                <th className="px-2 text-right">Aciertos</th>
                <th className="px-2 text-right">Intentos</th>
                <th className="px-3 text-right">Tiempo</th>
              </tr>
            </thead>
            <tbody>
              {SECTIONS.map((s) => {
                const r = sec[s.id]
                return (
                  <tr key={s.id} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-3 py-2.5">
                      <a href={href('practica', { section: s.id })} className="font-medium underline-offset-2 hover:underline">
                        {s.short}
                      </a>
                    </td>
                    <td className={`px-2 text-right font-semibold tabular-nums ${pctColor(r.pct, r.total)}`}>{r.total ? `${r.pct}%` : '—'}</td>
                    <td className="px-2 text-right tabular-nums">{r.total}</td>
                    <td className="px-3 text-right font-mono tabular-nums">{secMs[s.id] !== undefined ? fmtTime(secMs[s.id]!) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <a href={href('debilidades')} className="self-start text-sm font-semibold text-indigo-600 dark:text-indigo-400">
          Ver detalle por tema (debilidades) ›
        </a>
      </section>

      {state.sims.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Simulacros</h2>
          <ul className="flex flex-col gap-2">
            {state.sims
              .slice(-6)
              .reverse()
              .map((s) => {
                const pct = s.total ? Math.round((s.correct / s.total) * 100) : 0
                return (
                  <li key={s.at} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                    <span>
                      <span className="block text-sm font-medium">{fmtDay(s.at)}</span>
                      <span className="text-xs text-slate-500">
                        {s.correct}/{s.total} · {fmtTime(s.ms)}
                      </span>
                    </span>
                    <span className={`text-xl font-bold tabular-nums ${pctColor(pct, s.total)}`}>{pct}%</span>
                  </li>
                )
              })}
          </ul>
        </section>
      )}
    </div>
  )
}

const fmtDay = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function trend(recent: number, all: number) {
  const d = recent - all
  if (Math.abs(d) < 3) return 'estable'
  return d > 0 ? `▲ ${d} pts vs. promedio` : `▼ ${-d} pts vs. promedio`
}

function Tile({ label, value, hint, cls = '' }: { label: string; value: string; hint?: string; cls?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className={`text-2xl font-bold tabular-nums ${cls}`}>{value}</span>
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </div>
  )
}

/** Barras de preguntas por día; tocar una barra muestra el detalle. */
function DayBars({ days, goal }: { days: { date: string; total: number; correct: number }[]; goal: number }) {
  const [sel, setSel] = useState(days.length - 1)
  const max = Math.max(goal, ...days.map((d) => d.total), 1)
  const d = days[sel]
  const label = (iso: string) => {
    const [y, m, dd] = iso.split('-').map(Number)
    return new Date(y, m - 1, dd).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' })
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="mb-3 text-sm" aria-live="polite">
        <span className="font-semibold first-letter:uppercase">{label(d.date)}</span>:{' '}
        {d.total ? `${d.total} preguntas · ${Math.round((d.correct / d.total) * 100)}% de aciertos` : 'sin práctica'}
      </p>
      <div className="relative flex h-32 items-end gap-[2px]">
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-300 dark:border-slate-600"
          style={{ bottom: `${(goal / max) * 100}%` }}
          aria-hidden="true"
        >
          <span className="absolute -top-4 right-0 text-[0.65rem] text-slate-400">meta {goal}</span>
        </div>
        {days.map((x, i) => (
          <button
            key={x.date}
            type="button"
            onClick={() => setSel(i)}
            aria-label={`${label(x.date)}: ${x.total} preguntas`}
            aria-pressed={i === sel}
            className="group flex h-full flex-1 items-end"
          >
            <span
              className={`block w-full rounded-t-[4px] transition-colors ${
                i === sel ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-indigo-300 group-hover:bg-indigo-400 dark:bg-indigo-700'
              }`}
              style={{ height: x.total ? `${Math.max(3, (x.total / max) * 100)}%` : '2px', opacity: x.total ? 1 : 0.4 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[0.65rem] text-slate-400" aria-hidden="true">
        <span>{label(days[0].date)}</span>
        <span>hoy</span>
      </div>
    </div>
  )
}
