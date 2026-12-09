import { useCallback, useEffect, useRef, useState } from 'react'
import type { Attempt, Question, Section } from '../types'
import { sectionName } from '../types'
import { ESSAY_MINUTES, SIMULACRO } from '../config/exam'
import { useStore } from '../lib/store'
import { blockPool, simulacroBlock } from '../lib/selector'
import { navigate } from '../lib/router'
import { nowLocalIso } from '../lib/stats'
import { optionKey, useHotkeys } from '../lib/useHotkeys'
import { QUESTION_BY_ID } from '../data'
import { QuestionCard } from '../components/QuestionCard'
import { ProgressBar } from '../components/ProgressBar'
import { Timer } from '../components/Timer'
import { Icon } from '../components/Icon'
import { SimResults, type SimItem } from './Results'

interface Block {
  label?: string
  section: Section
  minutes: number
  qs: Question[]
}

interface Run {
  blocks: Block[]
  b: number
  i: number // i === qs.length → pantalla de fin de bloque
  answers: Record<string, number>
  times: Record<string, number>
  marks: string[]
  blockStart: number
  qStart: number
  totalStart: number
}

// El simulacro en curso se guarda para sobrevivir a recargas o a que iOS cierre la app.
const RUN_KEY = 'paep-trainer-sim-run'

function saveRun(r: Run | null) {
  try {
    if (!r) localStorage.removeItem(RUN_KEY)
    else localStorage.setItem(RUN_KEY, JSON.stringify({ ...r, blocks: r.blocks.map((b) => ({ ...b, qs: b.qs.map((q) => q.id) })) }))
  } catch {
    /* sin almacenamiento: el simulacro sigue en memoria */
  }
}

function loadRun(): Run | null {
  try {
    const raw = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null')
    if (!raw || !Array.isArray(raw.blocks)) return null
    const blocks: Block[] = raw.blocks.map((b: { section: Section; minutes: number; qs: string[] }) => ({
      ...b,
      qs: b.qs.map((id) => QUESTION_BY_ID.get(id)).filter(Boolean),
    }))
    if (!blocks.length || raw.b >= blocks.length) return null
    return { ...raw, blocks, qStart: Date.now() }
  } catch {
    return null
  }
}

export function Simulacro() {
  const { state, pool, dispatch } = useStore()
  const [run, setRunState] = useState<Run | null>(null)
  const [saved, setSaved] = useState<Run | null>(loadRun)
  const [result, setResult] = useState<{ items: SimItem[]; totalMs: number } | null>(null)
  const [escArmed, setEscArmed] = useState(false)
  const runRef = useRef<Run | null>(null)

  const setRun = useCallback((r: Run | null) => {
    runRef.current = r
    setRunState(r)
    saveRun(r)
  }, [])

  const plan = SIMULACRO.map((b) => ({ ...b, available: blockPool(pool, b).length }))

  const startRun = () => {
    const now = Date.now()
    setSaved(null)
    const used = new Set<string>()
    setRun({
      blocks: SIMULACRO.map((b) => ({ label: b.label, section: b.section, minutes: b.minutes, qs: simulacroBlock(pool, b, used, state.attempts) })).filter(
        (b) => b.qs.length > 0,
      ),
      b: 0,
      i: 0,
      answers: {},
      times: {},
      marks: [],
      blockStart: now,
      qStart: now,
      totalStart: now,
    })
  }

  const resume = () => {
    if (!saved) return
    setRun({ ...saved, qStart: Date.now() })
    setSaved(null)
  }

  const finish = useCallback(
    (r: Run) => {
      const items: SimItem[] = r.blocks.flatMap((bl) =>
        bl.qs.map((q) => ({ q, chosen: q.id in r.answers ? r.answers[q.id] : null, ms: r.times[q.id] ?? 0 })),
      )
      const at = nowLocalIso()
      const attempts: Attempt[] = items
        .filter((it) => it.chosen !== null)
        .map((it) => ({ questionId: it.q.id, chosen: it.chosen!, correct: it.chosen === it.q.answer, ms: it.ms, at, mode: 'simulacro' }))
      dispatch({ type: 'recordMany', attempts })
      const totalMs = Date.now() - r.totalStart
      const sections: Partial<Record<Section, { correct: number; total: number }>> = {}
      for (const it of items) {
        const s = (sections[it.q.section] ??= { correct: 0, total: 0 })
        s.total++
        if (it.chosen === it.q.answer) s.correct++
      }
      dispatch({ type: 'sim', sim: { at, correct: items.filter((i) => i.chosen === i.q.answer).length, total: items.length, ms: totalMs, sections } })
      setResult({ items, totalMs })
      setRun(null)
      window.scrollTo({ top: 0 })
    },
    [dispatch, setRun],
  )

  /** Acumula el tiempo de la pregunta actual y aplica `change`. */
  const step = useCallback(
    (change: (r: Run, now: number) => Partial<Run> | 'finish') => {
      const r = runRef.current
      if (!r) return
      const now = Date.now()
      const cur = r.blocks[r.b].qs[r.i]
      const times = cur ? { ...r.times, [cur.id]: (r.times[cur.id] ?? 0) + (now - r.qStart) } : r.times
      const base = { ...r, times, qStart: now }
      const c = change(base, now)
      if (c === 'finish') finish(base)
      else setRun({ ...base, ...c })
      window.scrollTo({ top: 0 })
    },
    [finish, setRun],
  )

  const update = (patch: Partial<Run>) => {
    const r = runRef.current
    if (r) setRun({ ...r, ...patch })
  }

  const goto = (i: number) => step(() => ({ i }))
  const nextBlock = useCallback(
    () => step((r, now) => (r.b + 1 < r.blocks.length ? { b: r.b + 1, i: 0, blockStart: now } : 'finish')),
    [step],
  )

  // Tiempo límite del bloque (se recalcula al volver de segundo plano).
  useEffect(() => {
    if (!run) return
    const check = () => {
      const r = runRef.current
      if (r && Date.now() - r.blockStart >= r.blocks[r.b].minutes * 60_000) nextBlock()
    }
    const limit = run.blocks[run.b].minutes * 60_000
    const t = setTimeout(check, Math.max(0, limit - (Date.now() - run.blockStart)) + 50)
    const onVis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [run?.b, run?.blockStart, nextBlock]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleMark = (id: string) => {
    const r = runRef.current
    if (r) update({ marks: r.marks.includes(id) ? r.marks.filter((x) => x !== id) : [...r.marks, id] })
  }
  const answer = (id: string, i: number) => {
    const r = runRef.current
    if (r) update({ answers: { ...r.answers, [id]: i } })
  }

  useHotkeys((e) => {
    if (e.key === 'Escape') {
      if (!run || escArmed) return navigate('')
      setEscArmed(true)
      setTimeout(() => setEscArmed(false), 2000)
      return
    }
    if (!run) {
      if (!result && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        if (saved) resume()
        else startRun()
      }
      return
    }
    const block = run.blocks[run.b]
    const q = block.qs[run.i]
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (q) goto(run.i + 1)
      else nextBlock()
      return
    }
    if (e.key === 'ArrowRight') return goto(Math.min(run.i + 1, block.qs.length))
    if (e.key === 'ArrowLeft') return goto(Math.max(run.i - 1, 0))
    if (!q) return
    if (e.key.toLowerCase() === 'f') return toggleMark(q.id)
    const i = optionKey(e, q.options.length)
    if (i !== null) answer(q.id, i)
  })

  if (result) return <SimResults items={result.items} totalMs={result.totalMs} />

  if (!run) {
    const totalQ = plan.reduce((s, b) => s + Math.min(b.questions, b.available), 0)
    const totalMin = plan.reduce((s, b) => s + b.minutes, 0)
    const savedAnswered = saved ? Object.keys(saved.answers).length : 0
    return (
      <div className="flex flex-col gap-5 py-2 pb-10">
        <h1 className="text-2xl font-bold">Simulacro cronometrado</h1>
        {saved && (
          <div className="anim-pop flex flex-col gap-3 rounded-2xl border-2 border-indigo-400 bg-indigo-50 p-4 dark:bg-indigo-950/50">
            <p className="font-semibold">Tienes un simulacro sin terminar</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Bloque {saved.b + 1} de {saved.blocks.length} ({sectionName(saved.blocks[saved.b].section)}) · {savedAnswered} respuestas. El
              tiempo del bloque siguió corriendo.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={resume} className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white">
                Reanudar
              </button>
              <button
                type="button"
                onClick={() => {
                  saveRun(null)
                  setSaved(null)
                }}
                className="rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700"
              >
                Descartar
              </button>
            </div>
          </div>
        )}
        <p className="text-slate-600 dark:text-slate-300">
          {totalQ} preguntas en {plan.length} bloques · {totalMin} min. Sin retroalimentación hasta el final. Cada bloque tiene su propio
          tiempo; al agotarse pasa al siguiente. Si sales o se cierra la app, puedes reanudarlo.
        </p>
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left">
            <thead className="bg-slate-100 text-sm text-slate-500 dark:bg-slate-900">
              <tr>
                <th className="px-3 py-2">Bloque</th>
                <th className="px-3">Preg.</th>
                <th className="px-3">Min</th>
              </tr>
            </thead>
            <tbody>
              {plan.map((b) => (
                <tr key={b.label} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-3 py-2">{b.label}</td>
                  <td className="px-3 tabular-nums">
                    {Math.min(b.questions, b.available)}
                    {b.available < b.questions && <span className="text-xs text-amber-600"> (banco: {b.available})</span>}
                  </td>
                  <td className="px-3 tabular-nums">{b.minutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hk text-sm text-slate-500">Atajos: 1–5/A–E responder · Enter siguiente · ←/→ navegar · F marcar · Esc×2 salir.</p>
        <p className="text-xs text-slate-400">
          Bloques y número de preguntas según la guía oficial PAEP-AD; los minutos por bloque son estimados (total oficial 2 h 45 min). El
          bloque 10 es el ensayo ({ESSAY_MINUTES} min): practícalo aparte con la Guía.
        </p>
        <button type="button" onClick={startRun} className="rounded-xl bg-indigo-600 px-8 py-4 text-lg font-semibold text-white sm:self-start">
          {saved ? 'Empezar uno nuevo' : 'Empezar'} <kbd className="hk ml-1 text-xs opacity-70">Enter</kbd>
        </button>
      </div>
    )
  }

  const block = run.blocks[run.b]
  const q = block.qs[run.i]
  const answeredInBlock = block.qs.filter((x) => x.id in run.answers).length
  const unanswered = block.qs.length - answeredInBlock
  const marked = block.qs.filter((x) => run.marks.includes(x.id))

  return (
    <div className="flex flex-col gap-4 pb-32" data-sim-running>
      <div className="sticky top-0 z-10 -mx-4 flex flex-col gap-2 bg-slate-50/95 px-4 pt-1 pb-2 backdrop-blur dark:bg-slate-950/95">
        <div className="flex items-center justify-between gap-2">
          <h1 className="truncate font-bold">
            {run.b + 1}/{run.blocks.length} · {block.label ?? sectionName(block.section)}
          </h1>
          <Timer key={run.b} start={run.blockStart} limitMs={block.minutes * 60_000} label="⏳" />
        </div>
        <ProgressBar value={answeredInBlock} max={block.qs.length} />
        <div className="flex flex-wrap gap-1.5" role="navigation" aria-label="Preguntas del bloque">
          {block.qs.map((x, i) => (
            <button
              key={x.id}
              type="button"
              onClick={() => goto(i)}
              aria-label={`Pregunta ${i + 1}${x.id in run.answers ? ', contestada' : ''}${run.marks.includes(x.id) ? ', marcada' : ''}`}
              aria-current={i === run.i ? 'step' : undefined}
              className={`h-8 w-8 rounded-lg text-xs font-semibold ${i === run.i ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-950' : ''} ${
                run.marks.includes(x.id)
                  ? 'bg-violet-200 text-violet-900'
                  : x.id in run.answers
                    ? 'bg-indigo-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            onClick={() => goto(block.qs.length)}
            aria-label="Fin del bloque"
            className={`h-8 rounded-lg px-2 text-xs font-semibold ${!q ? 'ring-2 ring-indigo-500' : ''} bg-slate-200 dark:bg-slate-800`}
          >
            Fin
          </button>
        </div>
        {escArmed && <p className="text-sm text-rose-600">Pulsa Esc otra vez para salir (podrás reanudarlo).</p>}
      </div>

      {q ? (
        <>
          <QuestionCard
            key={q.id}
            q={q}
            selected={run.answers[q.id] ?? null}
            revealed={false}
            flagged={run.marks.includes(q.id)}
            showMeta={false}
            onSelect={(i) => answer(q.id, i)}
          />
          <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-lg dark:border-slate-800 dark:bg-slate-900/95">
            <div className="mx-auto flex max-w-3xl gap-2 px-4 py-3">
              <button
                type="button"
                aria-label="Anterior"
                disabled={run.i === 0}
                onClick={() => goto(Math.max(0, run.i - 1))}
                className="rounded-xl border border-slate-300 px-4 py-3 disabled:opacity-30 dark:border-slate-700"
              >
                <Icon name="left" />
              </button>
              <button
                type="button"
                aria-pressed={run.marks.includes(q.id)}
                onClick={() => toggleMark(q.id)}
                className={`flex items-center gap-1 rounded-xl border px-3 py-3 text-sm ${run.marks.includes(q.id) ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300' : 'border-slate-300 dark:border-slate-700'}`}
              >
                <Icon name="flag" className="h-4 w-4" /> <span className="hidden min-[380px]:inline">Marcar</span>
              </button>
              <button
                type="button"
                onClick={() => goto(run.i + 1)}
                className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white active:scale-[0.98]"
              >
                {q.id in run.answers ? 'Siguiente' : 'Saltar'} <Icon name="right" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="anim-pop flex flex-col gap-4 py-6">
          <p className="text-xl font-semibold">Fin del bloque: {block.label ?? sectionName(block.section)}</p>
          <p>
            {unanswered > 0 ? `${unanswered} sin contestar. ` : 'Todas contestadas. '}
            {marked.length > 0 && `${marked.length} marcadas para revisar.`}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            {(marked.length > 0 || unanswered > 0) && (
              <button
                type="button"
                onClick={() => {
                  const target = block.qs.findIndex((x) => run.marks.includes(x.id) || !(x.id in run.answers))
                  goto(Math.max(0, target))
                }}
                className="rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700"
              >
                Revisar pendientes
              </button>
            )}
            <button type="button" onClick={nextBlock} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">
              {run.b + 1 < run.blocks.length ? 'Siguiente bloque' : 'Terminar y ver resultados'} <kbd className="hk ml-1 text-xs opacity-70">Enter</kbd>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
