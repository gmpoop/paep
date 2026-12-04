import type { Question } from '../types'
import { sectionName } from '../types'
import { Md } from '../lib/markdown'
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
  const stateOf = (i: number): OptionState => {
    if (!revealed) return selected === i ? 'selected' : 'idle'
    if (i === q.answer) return 'correct'
    if (i === selected) return 'wrong'
    return 'dim'
  }
  const correct = revealed && selected === q.answer
  return (
    <div className="flex flex-col gap-4">
      {showMeta && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <span>{sectionName(q.section)}</span>
          <span>·</span>
          <span>{q.topic}</span>
          <span>·</span>
          <span title="Dificultad">{'●'.repeat(q.difficulty)}{'○'.repeat(3 - q.difficulty)}</span>
          {!q.verified && <span className="rounded bg-amber-100 px-1.5 text-xs text-amber-800">no verificada</span>}
          {flagged && <span className="rounded bg-violet-100 px-1.5 text-xs text-violet-800 dark:bg-violet-900 dark:text-violet-200">⚑ en repaso</span>}
        </div>
      )}
      {q.passage && (
        <div className="max-h-[45vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 text-[0.95rem] leading-relaxed dark:border-slate-800 dark:bg-slate-900">
          <Md text={q.passage} />
        </div>
      )}
      <Md text={q.prompt} className="text-lg leading-relaxed font-medium" />
      <div className="flex flex-col gap-2.5">
        {q.options.map((o, i) => (
          <OptionButton key={i} index={i} text={o} state={stateOf(i)} disabled={revealed} onClick={() => onSelect(i)} />
        ))}
      </div>
      {revealed && (
        <div
          className={`rounded-xl border-l-4 p-4 ${correct ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' : 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'}`}
        >
          <p className={`mb-1 font-bold ${correct ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
            {selected === null ? 'Sin respuesta' : correct ? '¡Correcto!' : `Incorrecto. La respuesta es ${String.fromCharCode(65 + q.answer)}.`}
          </p>
          <Md text={q.explanation} />
          {q.tip && (
            <p className="mt-2 text-[0.95rem]">
              <span className="font-semibold">💡 Tip: </span>
              <Md text={q.tip} inline />
            </p>
          )}
          <p className="mt-2 text-xs text-slate-400">Fuente: {q.source}</p>
        </div>
      )}
    </div>
  )
}
