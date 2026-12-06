import type { Attempt, Question, Section } from '../types'
import { SECTIONS } from '../types'
import { fmtTime } from '../lib/stats'
import { Md } from '../lib/markdown'
import { href } from '../lib/router'

export function RoundSummary({ results, onAgain, mode }: { results: Attempt[]; onAgain: () => void; mode: string }) {
  const ok = results.filter((r) => r.correct).length
  const avg = results.length ? results.reduce((s, r) => s + r.ms, 0) / results.length : 0
  const pct = results.length ? Math.round((ok / results.length) * 100) : 0
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="text-5xl font-bold">{pct}%</p>
      <p className="text-lg">
        {ok} de {results.length} correctas · {fmtTime(avg)} promedio por pregunta
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onAgain} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">
          {mode === 'repaso' ? 'Seguir repasando' : 'Otra ronda'} <kbd className="ml-1 text-xs opacity-70">Enter</kbd>
        </button>
        <a href={href('')} className="rounded-xl border border-slate-300 px-6 py-3 dark:border-slate-700">
          Inicio <kbd className="text-xs opacity-60">Esc</kbd>
        </a>
      </div>
    </div>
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
      <div className="text-center">
        <p className="text-sm text-slate-500">Resultado del simulacro</p>
        <p className="text-5xl font-bold">{items.length ? Math.round((okAll / items.length) * 100) : 0}%</p>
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
            <details key={q.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <summary className="cursor-pointer">
                <span className="text-sm text-slate-500">
                  {SECTIONS.find((s) => s.id === q.section)?.short} · {q.topic}
                </span>
                <Md text={q.prompt} className="mt-1 font-medium" />
              </summary>
              {q.passage && (
                <div className="mt-2 max-h-60 overflow-y-auto rounded border border-slate-200 p-2 text-sm dark:border-slate-800">
                  <Md text={q.passage} />
                </div>
              )}
              <p className="mt-2 text-rose-600">
                Tu respuesta: {chosen === null ? 'sin contestar' : <Md inline text={`${String.fromCharCode(65 + chosen)}) ${q.options[chosen]}`} />}
              </p>
              <p className="text-emerald-600">
                Correcta: <Md inline text={`${String.fromCharCode(65 + q.answer)}) ${q.options[q.answer]}`} />
              </p>
              <Md text={q.explanation} className="mt-2" />
              {q.tip && <p className="mt-1 text-sm">💡 {q.tip}</p>}
            </details>
          ))}
        </div>
      )}
      <a href={href('')} className="self-center rounded-xl border border-slate-300 px-6 py-3 dark:border-slate-700">
        Volver al inicio <kbd className="text-xs opacity-60">Esc</kbd>
      </a>
    </div>
  )
}

