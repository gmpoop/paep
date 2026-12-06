import { useMemo, useState } from 'react'
import type { Section } from '../types'
import { SECTIONS } from '../types'
import { useStore } from '../lib/store'
import { QUESTION_BY_ID } from '../data'
import { href, navigate } from '../lib/router'
import { useHotkeys } from '../lib/useHotkeys'
import { ErrorItem } from './Results'

type View = 'pendientes' | 'todas'

/** Lectura rápida de errores: pregunta, tu respuesta, la correcta y la explicación. */
export function Errors() {
  const { state } = useStore()
  const [view, setView] = useState<View>('pendientes')
  const [section, setSection] = useState<Section | ''>('')
  useHotkeys((e) => {
    if (e.key === 'Escape') navigate('')
  })

  const items = useMemo(() => {
    // Última respuesta incorrecta de cada pregunta, la más reciente primero.
    const lastWrong = new Map<string, number>()
    for (const a of state.attempts) if (!a.correct) lastWrong.set(a.questionId, a.chosen)
    const ids = view === 'pendientes' ? Object.keys(state.review) : [...lastWrong.keys()]
    const order = new Map(state.attempts.map((a, i) => [a.questionId, i]))
    return ids
      .map((id) => ({ q: QUESTION_BY_ID.get(id), chosen: lastWrong.get(id) }))
      .filter((x): x is { q: NonNullable<typeof x.q>; chosen: number | undefined } => !!x.q && (!section || x.q.section === section))
      .sort((a, b) => (order.get(b.q.id) ?? -1) - (order.get(a.q.id) ?? -1))
  }, [state.attempts, state.review, view, section])

  const pendingN = Object.keys(state.review).filter((id) => QUESTION_BY_ID.has(id)).length
  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'}`

  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Mis errores</h1>
        {pendingN > 0 && (
          <a href={href('repaso')} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">
            Repasar {pendingN} ›
          </a>
        )}
      </div>
      <div className="flex gap-2" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'pendientes'} onClick={() => setView('pendientes')} className={chip(view === 'pendientes')}>
          Pendientes de repaso
        </button>
        <button type="button" role="tab" aria-selected={view === 'todas'} onClick={() => setView('todas')} className={chip(view === 'todas')}>
          Todas las falladas
        </button>
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button type="button" aria-pressed={!section} onClick={() => setSection('')} className={chip(!section)}>
          Todas
        </button>
        {SECTIONS.map((s) => (
          <button key={s.id} type="button" aria-pressed={section === s.id} onClick={() => setSection(s.id)} className={chip(section === s.id)}>
            {s.short}
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="py-10 text-center text-slate-500">
          {view === 'pendientes' ? 'No tienes errores pendientes. 🎉' : 'Todavía no has fallado preguntas aquí.'}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-slate-500">
            {items.length} pregunta{items.length === 1 ? '' : 's'} · toca una para ver la explicación
          </p>
          {items.map(({ q, chosen }) => (
            <ErrorItem key={q.id} q={q} chosen={chosen} />
          ))}
        </div>
      )}
    </div>
  )
}
