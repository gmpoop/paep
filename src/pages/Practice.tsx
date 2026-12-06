import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Attempt, Question, Section } from '../types'
import { SECTIONS, sectionName } from '../types'
import { useStore } from '../lib/store'
import { practiceQueue, reviewQueue } from '../lib/selector'
import { PRACTICE_ROUND } from '../config/exam'
import { navigate } from '../lib/router'
import { nowLocalIso } from '../lib/stats'
import { optionKey, useHotkeys } from '../lib/useHotkeys'
import { QuestionCard } from '../components/QuestionCard'
import { ProgressBar } from '../components/ProgressBar'
import { Timer } from '../components/Timer'
import { RoundSummary } from './Results'

interface Props {
  mode: 'practica' | 'repaso'
  section?: Section
  topic?: string
}

export function Practice({ mode, section, topic }: Props) {
  const { state, pool } = useStore()
  const [round, setRound] = useState(0)

  // La cola se calcula al iniciar cada ronda (no se recalcula al contestar).
  const queue = useMemo<Question[]>(
    () => (mode === 'repaso' ? reviewQueue(pool, state.review) : practiceQueue(pool, state.attempts, { section, topic, limit: PRACTICE_ROUND })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, section, topic, round, pool],
  )
  return <Round key={round} queue={queue} mode={mode} section={section} topic={topic} onAgain={() => setRound((r) => r + 1)} />
}

function Round({ queue, mode, section, topic, onAgain }: Props & { queue: Question[]; onAgain: () => void }) {
  const { state, dispatch, pool } = useStore()
  const [idx, setIdx] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [start, setStart] = useState(() => Date.now())
  const [stoppedAt, setStoppedAt] = useState<number | undefined>()
  const [results, setResults] = useState<Attempt[]>([])

  useEffect(() => {
    dispatch({ type: 'last', last: { mode, section, topic } })
  }, [dispatch, mode, section, topic])

  const q = queue[idx] as Question | undefined
  const done = idx >= queue.length

  const confirm = useCallback(() => {
    if (!q || revealed || selected === null) return
    const now = Date.now()
    const a: Attempt = { questionId: q.id, chosen: selected, correct: selected === q.answer, ms: now - start, at: nowLocalIso(), mode }
    dispatch({ type: 'record', attempt: a })
    setResults((r) => [...r, a])
    setRevealed(true)
    setStoppedAt(now)
  }, [q, revealed, selected, start, mode, dispatch])

  const next = useCallback(() => {
    setIdx((i) => i + 1)
    setSelected(null)
    setRevealed(false)
    setStart(Date.now())
    setStoppedAt(undefined)
    window.scrollTo({ top: 0 })
  }, [])

  useHotkeys((e) => {
    if (e.key === 'Escape') return navigate('')
    if (done) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onAgain()
      }
      return
    }
    if (!q) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (revealed) next()
      else confirm()
      return
    }
    if (e.key.toLowerCase() === 'f' && !e.shiftKey) {
      dispatch({ type: 'toggleFlag', id: q.id })
      return
    }
    if (!revealed) {
      const i = optionKey(e, q.options.length)
      if (i !== null) setSelected(i)
    }
  })

  const topics = useMemo(
    () => (section ? [...new Set(pool.filter((x) => x.section === section).map((x) => x.topic))].sort() : []),
    [pool, section],
  )

  const title =
    mode === 'repaso' ? 'Repaso de errores' : section ? sectionName(section) + (topic ? ` · ${topic}` : '') : 'Práctica mixta'

  if (queue.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-xl font-semibold">{mode === 'repaso' ? '¡No tienes nada pendiente de repaso! 🎉' : 'No hay preguntas con este filtro.'}</p>
        <p className="mt-2 text-slate-500">Esc para volver al inicio.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex flex-col gap-2 bg-slate-50/95 px-4 pt-2 pb-2 backdrop-blur dark:bg-slate-950/95">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="font-bold">{title}</h1>
            {mode === 'practica' && !section && (
              <select
                className="rounded border border-slate-300 bg-transparent px-1 text-sm dark:border-slate-700"
                value=""
                onChange={(e) => navigate('practica', { section: e.target.value })}
              >
                <option value="">Todas</option>
                {SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.short}
                  </option>
                ))}
              </select>
            )}
            {mode === 'practica' && section && topics.length > 1 && (
              <select
                className="max-w-[10rem] rounded border border-slate-300 bg-transparent px-1 text-sm dark:border-slate-700"
                value={topic ?? ''}
                onChange={(e) => navigate('practica', { section, topic: e.target.value || undefined })}
              >
                <option value="">Todos los temas</option>
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-500">
              {Math.min(idx + 1, queue.length)}/{queue.length}
            </span>
            {!done && <Timer start={start} stopped={stoppedAt} />}
          </div>
        </div>
        <ProgressBar value={idx + (revealed ? 1 : 0)} max={queue.length} />
      </div>

      {done ? (
        <RoundSummary results={results} onAgain={onAgain} mode={mode} />
      ) : (
        q && (
          <>
            <QuestionCard
              key={q.id}
              q={q}
              selected={selected}
              revealed={revealed}
              flagged={q.id in state.review}
              onSelect={(i) => {
                if (revealed) return
                setSelected(i)
              }}
            />
            <div className="flex flex-wrap items-center gap-3 pb-6">
              {!revealed ? (
                <button
                  type="button"
                  disabled={selected === null}
                  onClick={confirm}
                  className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white disabled:opacity-40"
                >
                  Confirmar <kbd className="ml-1 text-xs opacity-70">Enter</kbd>
                </button>
              ) : (
                <button type="button" onClick={next} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">
                  Siguiente <kbd className="ml-1 text-xs opacity-70">Enter</kbd>
                </button>
              )}
              <button
                type="button"
                onClick={() => dispatch({ type: 'toggleFlag', id: q.id })}
                className={`rounded-xl border px-4 py-3 text-sm ${state.flagged.includes(q.id) ? 'border-violet-500 text-violet-700 dark:text-violet-300' : 'border-slate-300 dark:border-slate-700'}`}
              >
                ⚑ {state.flagged.includes(q.id) ? 'Marcada' : 'Marcar'} <kbd className="text-xs opacity-60">F</kbd>
              </button>
              <span className="hidden text-xs text-slate-400 sm:inline">1–5 / A–E elegir · Esc inicio</span>
            </div>
          </>
        )
      )}
    </div>
  )
}
