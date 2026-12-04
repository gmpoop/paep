import { useMemo } from 'react'
import { SECTIONS } from '../types'
import { useStore } from '../lib/store'
import { QUESTION_BY_ID } from '../data'
import { byTopic } from '../lib/stats'
import { href, navigate } from '../lib/router'
import { useHotkeys } from '../lib/useHotkeys'

export function Weakness() {
  const { state, pool } = useStore()
  const rows = useMemo(() => byTopic(state.attempts, pool, QUESTION_BY_ID), [state.attempts, pool])
  useHotkeys((e) => {
    if (e.key === 'Escape') navigate('')
  })
  return (
    <div className="flex flex-col gap-4 pb-10">
      <h1 className="text-2xl font-bold">Panel de debilidades</h1>
      <p className="text-sm text-slate-500">Porcentaje de aciertos por tema, de peor a mejor. Los temas sin intentos van al final.</p>
      <div className="flex flex-col gap-2">
        {rows.map((r) => {
          const color = !r.total ? 'bg-slate-300' : r.pct >= 75 ? 'bg-emerald-500' : r.pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
          return (
            <div
              key={r.section + r.topic}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{r.topic}</span>
                  <span className="shrink-0 text-sm font-semibold">{r.total ? `${r.pct}%` : '—'}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{SECTIONS.find((s) => s.id === r.section)?.short}</span>
                  <span>
                    {r.correct}/{r.total} aciertos · {r.available} preg.
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className={`h-full ${color}`} style={{ width: `${r.total ? Math.max(r.pct, 3) : 0}%` }} />
                </div>
              </div>
              <a
                href={href('practica', { section: r.section, topic: r.topic })}
                className="shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white"
              >
                Practicar este tema
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}
