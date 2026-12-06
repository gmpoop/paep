import { useCallback, useEffect, useRef, useState } from 'react'
import type { Attempt, Question, Section } from '../types'
import { sectionName } from '../types'
import { SIMULACRO } from '../config/exam'
import { useStore } from '../lib/store'
import { simulacroBlock } from '../lib/selector'
import { navigate } from '../lib/router'
import { nowLocalIso } from '../lib/stats'
import { optionKey, useHotkeys } from '../lib/useHotkeys'
import { QuestionCard } from '../components/QuestionCard'
import { ProgressBar } from '../components/ProgressBar'
import { Timer } from '../components/Timer'
import { SimResults, type SimItem } from './Results'

interface Block {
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

export function Simulacro() {
  const { pool, dispatch } = useStore()
  const [run, setRun] = useState<Run | null>(null)
  const [result, setResult] = useState<{ items: SimItem[]; totalMs: number } | null>(null)
  const [escArmed, setEscArmed] = useState(false)
  const runRef = useRef<Run | null>(null)
  useEffect(() => {
    runRef.current = run
  }, [run])

  const plan = SIMULACRO.map((b) => ({ ...b, available: pool.filter((q) => q.section === b.section).length }))

  const startRun = () => {
    const now = Date.now()
    setRun({
      blocks: SIMULACRO.map((b) => ({ section: b.section, minutes: b.minutes, qs: simulacroBlock(pool, b.section, b.questions) })).filter(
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
      setResult({ items, totalMs: Date.now() - r.totalStart })
      runRef.current = null
      setRun(null)
      window.scrollTo({ top: 0 })
    },
    [dispatch],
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
      else {
        const nextRun = { ...base, ...c }
        runRef.current = nextRun
        setRun(nextRun)
      }
      window.scrollTo({ top: 0 })
    },
    [finish],
  )

  const goto = (i: number) => step(() => ({ i }))
  const nextBlock = useCallback(
    () => step((r, now) => (r.b + 1 < r.blocks.length ? { b: r.b + 1, i: 0, blockStart: now } : 'finish')),
    [step],
  )

  // Tiempo límite del bloque.
  useEffect(() => {
    if (!run) return
    const limit = run.blocks[run.b].minutes * 60_000
    const left = limit - (Date.now() - run.blockStart)
    const t = setTimeout(nextBlock, Math.max(0, left))
    return () => clearTimeout(t)
  }, [run?.b, run?.blockStart, nextBlock]) // eslint-disable-line react-hooks/exhaustive-deps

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
        startRun()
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
    if (e.key.toLowerCase() === 'f') {
      setRun({ ...run, marks: run.marks.includes(q.id) ? run.marks.filter((x) => x !== q.id) : [...run.marks, q.id] })
      return
    }
    const i = optionKey(e, q.options.length)
    if (i !== null) setRun({ ...run, answers: { ...run.answers, [q.id]: i } })
  })

  if (result) return <SimResults items={result.items} totalMs={result.totalMs} />

  if (!run) {
    const totalQ = plan.reduce((s, b) => s + Math.min(b.questions, b.available), 0)
    const totalMin = plan.reduce((s, b) => s + b.minutes, 0)
    return (
      <div className="flex flex-col gap-5 py-4">
        <h1 className="text-2xl font-bold">Simulacro cronometrado</h1>
        <p className="text-slate-600 dark:text-slate-300">
          {totalQ} preguntas en {plan.length} bloques · {totalMin} min. Sin retroalimentación hasta el final. Cada bloque tiene su propio
          tiempo; al agotarse pasa al siguiente.
        </p>
        <table className="w-full text-left">
          <thead className="text-sm text-slate-500">
            <tr>
              <th>Bloque</th>
              <th>Preguntas</th>
              <th>Minutos</th>
            </tr>
          </thead>
          <tbody>
            {plan.map((b) => (
              <tr key={b.section} className="border-t border-slate-200 dark:border-slate-800">
                <td className="py-1.5">{sectionName(b.section)}</td>
                <td>
                  {Math.min(b.questions, b.available)}
                  {b.available < b.questions && <span className="text-xs text-amber-600"> (banco: {b.available})</span>}
                </td>
                <td>{b.minutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-slate-500">
          Ajusta preguntas y minutos en <code>src/config/exam.ts</code>. Atajos: 1–5/A–E responder · Enter siguiente · ←/→ navegar · F marcar ·
          Esc×2 salir.
        </p>
        <button type="button" onClick={startRun} className="self-start rounded-xl bg-indigo-600 px-8 py-3 text-lg font-semibold text-white">
          Empezar <kbd className="ml-1 text-xs opacity-70">Enter</kbd>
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
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex flex-col gap-2 bg-slate-50/95 px-4 pt-2 pb-2 backdrop-blur dark:bg-slate-950/95">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-bold">
            Bloque {run.b + 1}/{run.blocks.length}: {sectionName(block.section)}
          </h1>
          <Timer key={run.b} start={run.blockStart} limitMs={block.minutes * 60_000} label="⏳" />
        </div>
        <ProgressBar value={answeredInBlock} max={block.qs.length} />
        <div className="flex flex-wrap gap-1">
          {block.qs.map((x, i) => (
            <button
              key={x.id}
              type="button"
              tabIndex={-1}
              onClick={() => goto(i)}
              className={`h-7 w-7 rounded text-xs font-semibold ${
                i === run.i ? 'ring-2 ring-indigo-500' : ''
              } ${run.marks.includes(x.id) ? 'bg-violet-200 text-violet-900' : x.id in run.answers ? 'bg-indigo-500 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        {escArmed && <p className="text-sm text-rose-600">Pulsa Esc otra vez para abandonar el simulacro.</p>}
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
            onSelect={(i) => setRun({ ...run, answers: { ...run.answers, [q.id]: i } })}
          />
          <div className="flex flex-wrap gap-3 pb-6">
            <button type="button" onClick={() => goto(Math.max(0, run.i - 1))} className="rounded-xl border border-slate-300 px-4 py-3 dark:border-slate-700">
              ← Anterior
            </button>
            <button type="button" onClick={() => goto(run.i + 1)} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">
              {q.id in run.answers ? 'Siguiente' : 'Saltar'} <kbd className="ml-1 text-xs opacity-70">Enter</kbd>
            </button>
            <button
              type="button"
              onClick={() => setRun({ ...run, marks: run.marks.includes(q.id) ? run.marks.filter((x) => x !== q.id) : [...run.marks, q.id] })}
              className={`rounded-xl border px-4 py-3 text-sm ${run.marks.includes(q.id) ? 'border-violet-500 text-violet-700' : 'border-slate-300 dark:border-slate-700'}`}
            >
              ⚑ Marcar <kbd className="text-xs opacity-60">F</kbd>
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start gap-4 py-8">
          <p className="text-xl font-semibold">Fin del bloque {sectionName(block.section)}</p>
          <p>
            {unanswered > 0 ? `${unanswered} sin contestar. ` : 'Todas contestadas. '}
            {marked.length > 0 && `${marked.length} marcadas para revisar.`}
          </p>
          <div className="flex flex-wrap gap-3">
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
              {run.b + 1 < run.blocks.length ? 'Siguiente bloque' : 'Terminar y ver resultados'} <kbd className="ml-1 text-xs opacity-70">Enter</kbd>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
