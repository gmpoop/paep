import { Md } from '../lib/markdown'

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim'

const styles: Record<OptionState, string> = {
  idle: 'border-slate-200 bg-white hover:border-indigo-400 active:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:active:bg-slate-800',
  selected: 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-400 dark:bg-indigo-950',
  correct: 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400 dark:bg-emerald-950',
  wrong: 'anim-shake border-rose-500 bg-rose-50 ring-2 ring-rose-400 dark:bg-rose-950',
  dim: 'border-slate-200 bg-white opacity-55 dark:border-slate-800 dark:bg-slate-900',
}

const badge: Record<OptionState, string> = {
  idle: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  selected: 'bg-indigo-600 text-white',
  correct: 'bg-emerald-600 text-white',
  wrong: 'bg-rose-600 text-white',
  dim: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
}

export function OptionButton({
  index,
  text,
  state,
  onClick,
  disabled,
}: {
  index: number
  text: string
  state: OptionState
  onClick: () => void
  disabled?: boolean
}) {
  const letter = String.fromCharCode(65 + index)
  const mark = state === 'correct' ? '✓' : state === 'wrong' ? '✗' : letter
  const srState = state === 'correct' ? ' (correcta)' : state === 'wrong' ? ' (tu respuesta, incorrecta)' : ''
  return (
    <button
      type="button"
      role="radio"
      aria-checked={state === 'selected' || state === 'wrong' || (state === 'correct' && disabled)}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
      className={`flex min-h-[3.25rem] w-full items-start gap-3 rounded-xl border-2 px-3.5 py-3 text-left transition-[background-color,border-color,transform] duration-100 active:scale-[0.99] ${styles[state]}`}
    >
      <span
        className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm font-bold ${badge[state]}`}
        aria-hidden="true"
      >
        {mark}
      </span>
      <span className="sr-only">Opción {letter}{srState}: </span>
      <Md text={text} inline className="min-w-0 flex-1 pt-0.5 break-words" />
    </button>
  )
}
