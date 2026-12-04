import { Md } from '../lib/markdown'

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim'

const styles: Record<OptionState, string> = {
  idle: 'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800',
  selected: 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-400 dark:bg-indigo-950',
  correct: 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400 dark:bg-emerald-950',
  wrong: 'border-rose-500 bg-rose-50 ring-2 ring-rose-400 dark:bg-rose-950',
  dim: 'border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-900',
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
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors duration-100 ${styles[state]}`}
    >
      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-sm font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {String.fromCharCode(65 + index)}
      </span>
      <Md text={text} inline className="pt-0.5" />
    </button>
  )
}
