import { useEffect, useState } from 'react'
import { SLOW_SECONDS } from '../config/exam'
import { fmtTime } from '../lib/stats'

/** Cronómetro por pregunta (ascendente) o cuenta regresiva si se pasa `limitMs`. */
export function Timer({ start, stopped, limitMs, label }: { start: number; stopped?: number; limitMs?: number; label?: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (stopped) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [stopped])
  const elapsed = (stopped ?? now) - start
  if (limitMs !== undefined) {
    const left = Math.max(0, limitMs - elapsed)
    const warn = left < 60_000
    return (
      <span className={`font-mono tabular-nums ${warn ? 'font-bold text-rose-600' : 'text-slate-600 dark:text-slate-300'}`}>
        {label} {fmtTime(left)}
      </span>
    )
  }
  const slow = elapsed > SLOW_SECONDS * 1000
  return (
    <span
      className={`rounded-md px-2 py-0.5 font-mono tabular-nums ${slow ? 'bg-amber-100 font-bold text-amber-700 dark:bg-amber-900/50 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'}`}
      title={slow ? `Más de ${SLOW_SECONDS} s` : undefined}
    >
      ⏱ {fmtTime(elapsed)}
    </span>
  )
}
