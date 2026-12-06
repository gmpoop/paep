import type { Attempt, Question, Section } from '../types'
import { SECTIONS } from '../types'
import { fmtTime } from '../lib/stats'
import { Md } from '../lib/markdown'
import { href } from '../lib/router'
import { QUESTION_BY_ID } from '../data'

export function RoundSummary({ results, onAgain, mode }: { results: Attempt[]; onAgain: () => void; mode: string }) {
  const ok = results.filter((r) => r.correct).length
  const avg = results.length ? results.reduce((s, r) => s + r.ms, 0) / results.length : 0
  const pct = results.length ? Math.round((ok / results.length) * 100) : 0
  const wrong = results.filter((r) => !r.correct)
  const msg = pct >= 85 ? '¡Excelente ronda! 🚀' : pct >= 70 ? '¡Muy bien! 💪' : pct >= 50 ? 'Vas bien, sigue así 👍' : 'Repasa las explicaciones y vuelve a intentarlo 📚'
  return (
    <div className="anim-pop flex flex-col gap-6 py-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <ScoreRing pct={pct} />
        <p className="text-lg font-semibold">{msg}</p>
        <p className="text-slate-600 dark:text-slate-300">
          {ok} de {results.length} correctas · {fmtTime(avg)} promedio por pregunta
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button type="button" onClick={onAgain} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">
          {mode === 'repaso' ? 'Seguir repasando' : 'Otra ronda'} <kbd className="hk ml-1 text-xs opacity-70">Enter</kbd>
        </button>
        {wrong.length > 0 && mode !== 'repaso' && (
          <a href={href('repaso')} className="rounded-xl border border-indigo-300 px-6 py-3 text-center font-semibold text-indigo-700 dark:border-indigo-700 dark:text-indigo-300">
            Repasar mis errores
          </a>
        )}
        <a href={href('')} className="rounded-xl border border-slate-300 px-6 py-3 text-center dark:border-slate-700">
          Inicio <kbd className="hk text-xs opacity-60">Esc</kbd>
        </a>
      </div>
      {wrong.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Errores de esta ronda ({wrong.length})</h2>
          {wrong.map((a) => {
            const q = QUESTION_BY_ID.get(a.questionId)
            return q ? <ErrorItem key={a.questionId + a.at} q={q} chosen={a.chosen} /> : null
          })}
        </section>
      )}
    </div>
  )
}

/** Anillo con el porcentaje de aciertos. */
export function ScoreRing({ pct, size = 128 }: { pct: number; size?: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  const color = pct >= 75 ? 'text-emerald-500' : pct >= 50 ? 'text-amber-500' : 'text-rose-500'
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`${pct}% de aciertos`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-slate-200 dark:stroke-slate-800" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          stroke="currentColor"
          className={`${color} transition-[stroke-dashoffset] duration-700`}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-3xl font-bold">{pct}%</span>
    </div>
  )
}

/** Pregunta fallada, plegable, con tu respuesta, la correcta y la explicación. */
export function ErrorItem({ q, chosen, defaultOpen = false }: { q: Question; chosen?: number | null; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <summary className="list-none">
        <span className="flex items-center justify-between gap-2 text-sm text-slate-500">
          <span>
            {SECTIONS.find((s) => s.id === q.section)?.short} · {q.topic}
          </span>
          <span aria-hidden="true" className="transition group-open:rotate-180">▾</span>
        </span>
        <Md text={q.prompt} className="mt-1 font-medium" />
      </summary>
      {q.passage && (
        <div className="mt-2 max-h-60 overflow-y-auto rounded border border-slate-200 p-2 text-sm dark:border-slate-800">
          <Md text={q.passage} />
        </div>
      )}
      {typeof chosen === 'number' && chosen >= 0 && chosen !== q.answer && (
        <p className="mt-2 text-rose-600 dark:text-rose-400">
          ✗ Tu respuesta: <Md inline text={`${String.fromCharCode(65 + chosen)}) ${q.options[chosen]}`} />
        </p>
      )}
      {chosen === null && <p className="mt-2 text-rose-600 dark:text-rose-400">✗ Sin contestar</p>}
      <p className="text-emerald-700 dark:text-emerald-400">
        ✓ Correcta: <Md inline text={`${String.fromCharCode(65 + q.answer)}) ${q.options[q.answer]}`} />
      </p>
      <Md text={q.explanation} className="mt-2" />
      {q.tip && (
        <p className="mt-1 text-sm">
          💡 <Md inline text={q.tip} />
        </p>
      )}
    </details>
  )
}

export interface SimItem {
  q: Question
  chosen: number | null
  ms: number
}

export function SimResults({ items, totalMs }: { items: SimItem[]; totalMs: number }) {
  const sections = SECTIONS.filter((s) => items.some((i) => i.q.section === s.id))
  const per = (s: Section) => {
    const its = items.filter((i) => i.q.section === s)
    const ok = its.filter((i) => i.chosen === i.q.answer).length
    const ms = its.reduce((a, i) => a + i.ms, 0)
    return { ok, n: its.length, pct: its.length ? Math.round((ok / its.length) * 100) : 0, avg: its.length ? ms / its.length : 0 }
  }
  const okAll = items.filter((i) => i.chosen === i.q.answer).length
  const errors = items.filter((i) => i.chosen !== i.q.answer)
  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="anim-pop flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-slate-500">Resultado del simulacro</p>
        <ScoreRing pct={items.length ? Math.round((okAll / items.length) * 100) : 0} />
        <p>
          {okAll} de {items.length} correctas · tiempo total {fmtTime(totalMs)}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-sm text-slate-500">
            <tr>
              <th className="py-1">Sección</th>
              <th>Aciertos</th>
              <th>%</th>
              <th>Prom./preg.</th>
            </tr>
          </thead>
          <tbody>
            {sections.map((s) => {
              const r = per(s.id)
              return (
                <tr key={s.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="py-2 font-medium">{s.short}</td>
                  <td>
                    {r.ok}/{r.n}
                  </td>
                  <td className={r.pct >= 75 ? 'text-emerald-600' : r.pct >= 50 ? 'text-amber-600' : 'text-rose-600'}>{r.pct}%</td>
                  <td className="font-mono">{fmtTime(r.avg)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {errors.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">Errores ({errors.length})</h2>
          {errors.map(({ q, chosen }) => (
            <ErrorItem key={q.id} q={q} chosen={chosen} />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        {errors.length > 0 && (
          <a href={href('repaso')} className="rounded-xl bg-indigo-600 px-6 py-3 text-center font-semibold text-white">
            Repasar mis errores
          </a>
        )}
        <a href={href('')} className="rounded-xl border border-slate-300 px-6 py-3 text-center dark:border-slate-700">
          Volver al inicio <kbd className="hk text-xs opacity-60">Esc</kbd>
        </a>
      </div>
    </div>
  )
}

