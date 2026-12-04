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
  const color = answered === 0 ? 'text-slate-400' : pct >= 75 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-rose-600'
  return (
    <a
      href={href('practica', { section })}
      className="group flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-400 hover:shadow dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold leading-tight">{name}</span>
        <kbd className="rounded border border-slate-300 px-1.5 text-xs text-slate-500 dark:border-slate-700">{hotkey}</kbd>
      </div>
      <span className={`text-3xl font-bold ${color}`}>{answered ? `${pct}%` : '—'}</span>
      <span className="text-sm text-slate-500 dark:text-slate-400">
        {answered}/{available} preguntas vistas
      </span>
    </a>
  )
}
