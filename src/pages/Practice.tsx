import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Attempt, Question, Section } from '../types'
import { SECTIONS, sectionName } from '../types'
import { useStore } from '../lib/store'
import { practiceQueue, reviewQueue } from '../lib/selector'
import { href, navigate } from '../lib/router'
import { nowLocalIso } from '../lib/stats'
import { optionKey, useHotkeys } from '../lib/useHotkeys'
import { QuestionCard } from '../components/QuestionCard'
import { ProgressBar } from '../components/ProgressBar'
import { Timer } from '../components/Timer'
import { Icon } from '../components/Icon'
import { RoundSummary } from './Results'

interface Props {
  mode: 'practica' | 'repaso'
  section?: Section
  topic?: string
}

export function Practice({ mode, section, topic }: Props) {
  const { state, pool } = useStore()
  const [round, setRound] = useState(0)
  const limit = state.settings.roundSize

  // La cola se calcula al iniciar cada ronda (no se recalcula al contestar).
  const queue = useMemo<Question[]>(
    () => (mode === 'repaso' ? reviewQueue(pool, state.review) : practiceQueue(pool, state.attempts, { section, topic, limit })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, section, topic, round, pool, limit],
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
  const quick = state.settings.quickAnswer

  useEffect(() => {
    dispatch({ type: 'last', last: { mode, section, topic } })
  }, [dispatch, mode, section, topic])

  const q = queue[idx] as Question | undefined
  const done = idx >= queue.length

  const confirm = useCallback(
    (choice: number | null = selected) => {
      if (!q || revealed || choice === null) return
      const now = Date.now()
      const a: Attempt = { questionId: q.id, chosen: choice, correct: choice === q.answer, ms: now - start, at: nowLocalIso(), mode }
      dispatch({ type: 'record', attempt: a })
      setResults((r) => [...r, a])
      setSelected(choice)
      setRevealed(true)
      setStoppedAt(now)
    },
    [q, revealed, selected, start, mode, dispatch],
  )

  const choose = (i: number) => {
    if (revealed) return
    // Tocar la misma opción dos veces (o el modo «respuesta rápida») confirma.
    if (quick || selected === i) confirm(i)
    else setSelected(i)
  }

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
      if (i === null) return
      if (quick) confirm(i)
      else setSelected(i)
    }
  })

  const topics = useMemo(
    () => (section ? [...new Set(pool.filter((x) => x.section === section).map((x) => x.topic))].sort() : []),
    [pool, section],
  )

  const okCount = results.filter((r) => r.correct).length
  const title = mode === 'repaso' ? 'Repaso de errores' : section ? sectionName(section) : 'Práctica mixta'

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-5xl">{mode === 'repaso' ? '🎉' : '🤔'}</p>
        <p className="text-xl font-semibold">{mode === 'repaso' ? '¡No tienes errores pendientes de repaso!' : 'No hay preguntas con este filtro.'}</p>
        <a href={href('')} className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white">
          Volver al inicio
        </a>
      </div>
    )
  }

  const flaggedNow = q ? state.flagged.includes(q.id) : false
  const selectCls = 'min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900'

  return (
    <div className="flex flex-col gap-4 pb-32">
      <div className="sticky top-0 z-10 -mx-4 flex flex-col gap-2 bg-slate-50/95 px-4 pt-1 pb-2 backdrop-blur dark:bg-slate-950/95">
        <div className="flex items-center justify-between gap-2">
          <h1 className="truncate font-bold">{title}</h1>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            {results.length > 0 && (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400" aria-label={`${okCount} correctas`}>
                ✓ {okCount}
              </span>
            )}
            <span className="text-slate-500 tabular-nums">
              {Math.min(idx + 1, queue.length)}/{queue.length}
            </span>
            {!done && <Timer start={start} stopped={stoppedAt} />}
          </div>
        </div>
        {mode === 'practica' && (
          <div className="flex gap-2">
            <select
              aria-label="Sección"
              className={selectCls}
              value={section ?? ''}
              onChange={(e) => navigate('practica', { section: e.target.value || undefined })}
            >
              <option value="">Todas las secciones</option>
              {SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.short}
                </option>
              ))}
            </select>
            {section && topics.length > 1 && (
              <select
                aria-label="Tema"
                className={`${selectCls} flex-1`}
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
        )}
        <ProgressBar value={idx + (revealed ? 1 : 0)} max={queue.length} />
      </div>

      {done ? (
        <RoundSummary results={results} onAgain={onAgain} mode={mode} />
      ) : (
        q && (
          <>
            <QuestionCard key={q.id} q={q} selected={selected} revealed={revealed} flagged={q.id in state.review} onSelect={choose} />
            {!revealed && !quick && (
              <p className="text-center text-xs text-slate-400">
                <span className="hk">1–5 / A–E elegir · Enter confirmar · F marcar · Esc salir</span>
                <span className="touch-only">Toca una opción; tócala otra vez para confirmar.</span>
              </p>
            )}
            <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-lg dark:border-slate-800 dark:bg-slate-900/95">
              <div className="mx-auto flex max-w-3xl gap-2 px-4 py-3">
                <button
                  type="button"
                  aria-pressed={flaggedNow}
                  aria-label={flaggedNow ? 'Quitar marca' : 'Marcar para repasar'}
                  onClick={() => dispatch({ type: 'toggleFlag', id: q.id })}
                  className={`flex items-center gap-1 rounded-xl border px-4 py-3 text-sm font-medium ${flaggedNow ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  <Icon name="flag" className="h-4 w-4" />
                  {flaggedNow ? 'Marcada' : 'Marcar'}
                </button>
                {!revealed ? (
                  <button
                    type="button"
                    disabled={selected === null}
                    onClick={() => confirm()}
                    className="flex-1 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-40"
                  >
                    {selected === null ? 'Elige una opción' : 'Confirmar'} <kbd className="hk ml-1 text-xs opacity-70">Enter</kbd>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={next}
                    autoFocus
                    className="flex-1 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition active:scale-[0.98]"
                  >
                    {idx + 1 < queue.length ? 'Siguiente' : 'Ver resultado'} <kbd className="hk ml-1 text-xs opacity-70">Enter</kbd>
                  </button>
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
