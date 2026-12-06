import type { Section } from '../types'
import { href } from '../lib/router'

export function SectionCard({
  section,
  name,
  pct,
  answered,
  available,
  hotkey,
}: {
  section: Section
  name: string
  pct: number
  answered: number
  available: number
  hotkey: number
}) {
  const color = answered === 0 ? 'text-slate-400' : pct >= 75 ? 'text-emerald-600 dark:text-emerald-400' : pct >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
  const cover = available ? Math.round((answered / available) * 100) : 0
  return (
    <a
      href={href('practica', { section })}
      className="flex flex-col gap-1.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition active:scale-[0.98] hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
      aria-label={`${name}: ${answered ? `${pct}% de aciertos` : 'sin intentos'}, ${answered} de ${available} vistas`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold leading-tight">{name}</span>
        <kbd className="hk rounded border border-slate-300 px-1.5 text-xs text-slate-500 dark:border-slate-700">{hotkey}</kbd>
      </div>
      <span className={`text-3xl font-bold tabular-nums ${color}`}>{answered ? `${pct}%` : '—'}</span>
      <div className="h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden="true">
        <div className="h-full rounded-full bg-indigo-400" style={{ width: `${cover}%` }} />
      </div>
      <span className="text-xs text-slate-500 dark:text-slate-400">
        {answered}/{available} vistas
      </span>
    </a>
  )
}
