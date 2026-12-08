import { useEffect, useRef, useState } from 'react'
import type { Question } from '../types'
import { sectionName } from '../types'
import { Md } from '../lib/markdown'
import { LESSON_BY_TOPIC } from '../data/aprende'
import { OptionButton, type OptionState } from './OptionButton'

export function QuestionCard({
  q,
  selected,
  revealed,
  flagged,
  onSelect,
  showMeta = true,
}: {
  q: Question
  selected: number | null
  revealed: boolean
  flagged: boolean
  onSelect: (i: number) => void
  showMeta?: boolean
}) {
  const feedbackRef = useRef<HTMLDivElement>(null)
  const [passageOpen, setPassageOpen] = useState(true)
  const stateOf = (i: number): OptionState => {
    if (!revealed) return selected === i ? 'selected' : 'idle'
    if (i === q.answer) return 'correct'
    if (i === selected) return 'wrong'
    return 'dim'
  }
  const correct = revealed && selected === q.answer
  const lesson = q.section === 'cuantitativo' ? LESSON_BY_TOPIC.get(q.topic) : undefined

  // Al revelar, lleva la explicación a la vista (en el celular queda debajo de las opciones).
  useEffect(() => {
    if (revealed) feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [revealed])

  return (
    <article className="anim-slide flex flex-col gap-4" aria-label="Pregunta">
      {showMeta && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
          <span>{sectionName(q.section)}</span>
          <span aria-hidden="true">·</span>
          <span>{q.topic}</span>
          <span aria-hidden="true">·</span>
          <span aria-label={`Dificultad ${q.difficulty} de 3`}>
            {'●'.repeat(q.difficulty)}
            {'○'.repeat(3 - q.difficulty)}
          </span>
          {!q.verified && <span className="rounded bg-amber-100 px-1.5 text-xs text-amber-800">no verificada</span>}
          {flagged && (
            <span className="rounded bg-violet-100 px-1.5 text-xs text-violet-800 dark:bg-violet-900 dark:text-violet-200">⚑ en repaso</span>
          )}
        </div>
      )}
      {q.passage && (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setPassageOpen((o) => !o)}
            aria-expanded={passageOpen}
            className="flex w-full items-center justify-between px-4 py-2 text-sm font-semibold text-slate-500"
          >
            Texto de lectura <span aria-hidden="true">{passageOpen ? '▲ ocultar' : '▼ mostrar'}</span>
          </button>
          {passageOpen && (
            <div className="max-h-[50vh] overflow-y-auto overscroll-contain border-t border-slate-100 px-4 py-3 text-[0.95rem] leading-relaxed dark:border-slate-800">
              <Md text={q.passage} />
            </div>
          )}
        </div>
      )}
      <Md text={q.prompt} className="text-lg leading-relaxed font-medium" />
      <div role="radiogroup" aria-label="Opciones" className="flex flex-col gap-2.5">
        {q.options.map((o, i) => (
          <OptionButton key={i} index={i} text={o} state={stateOf(i)} disabled={revealed} onClick={() => onSelect(i)} />
        ))}
      </div>
      <div ref={feedbackRef} aria-live="polite" className="scroll-mb-28">
        {revealed && (
          <div
            className={`anim-pop rounded-xl border-l-4 p-4 ${correct ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' : 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'}`}
          >
            <p className={`mb-1 font-bold ${correct ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
              {selected === null ? 'Sin respuesta' : correct ? '¡Correcto! ✓' : `Incorrecto. La respuesta es ${String.fromCharCode(65 + q.answer)}.`}
            </p>
            <Md text={q.explanation} />
            {q.tip && (
              <p className="mt-2 text-[0.95rem]">
                <span className="font-semibold">💡 Tip: </span>
                <Md text={q.tip} inline />
              </p>
            )}
            {lesson && (
              <details className="mt-3 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/60">
                <summary className="font-semibold text-indigo-600 dark:text-indigo-400">🧠 Entender la fórmula: {lesson.title}</summary>
                <Md text={lesson.body} className="aprende mt-2 leading-relaxed" />
              </details>
            )}
            <p className="mt-2 text-xs text-slate-400">Fuente: {q.source}</p>
          </div>
        )}
      </div>
    </article>
  )
}
