import type { Attempt, Question, Section } from '../types'

export interface Rate {
  correct: number
  total: number
  pct: number
}

const rate = (correct: number, total: number): Rate => ({
  correct,
  total,
  pct: total ? Math.round((correct / total) * 100) : 0,
})

export function bySection(attempts: Attempt[], byId: Map<string, Question>): Record<Section, Rate & { distinct: number }> {
  const acc: Record<string, { c: number; t: number; ids: Set<string> }> = {}
  for (const a of attempts) {
    const q = byId.get(a.questionId)
    if (!q) continue
    const s = (acc[q.section] ??= { c: 0, t: 0, ids: new Set() })
    s.t++
    if (a.correct) s.c++
    s.ids.add(q.id)
  }
  const out = {} as Record<Section, Rate & { distinct: number }>
  for (const s of ['verbal', 'cuantitativo', 'integrado', 'redaccion', 'ingles'] as Section[]) {
    const v = acc[s]
    out[s] = { ...rate(v?.c ?? 0, v?.t ?? 0), distinct: v?.ids.size ?? 0 }
  }
  return out
}

export interface TopicRate extends Rate {
  section: Section
  topic: string
  available: number
}

export function byTopic(attempts: Attempt[], questions: Question[], byId: Map<string, Question>): TopicRate[] {
  const m = new Map<string, TopicRate>()
  const key = (s: Section, t: string) => `${s}::${t}`
  for (const q of questions) {
    const k = key(q.section, q.topic)
    const r = m.get(k) ?? { section: q.section, topic: q.topic, correct: 0, total: 0, pct: 0, available: 0 }
    r.available++
    m.set(k, r)
  }
  for (const a of attempts) {
    const q = byId.get(a.questionId)
    if (!q) continue
    const r = m.get(key(q.section, q.topic))
    if (!r) continue
    r.total++
    if (a.correct) r.correct++
  }
  const list = [...m.values()].map((r) => ({ ...r, pct: r.total ? Math.round((r.correct / r.total) * 100) : 0 }))
  // Peor a mejor; los temas sin intentos al final.
  return list.sort((a, b) => {
    if (!a.total !== !b.total) return a.total ? -1 : 1
    return a.pct - b.pct || b.total - a.total
  })
}

export const localDate = (d = new Date()) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const nowLocalIso = () => {
  const d = new Date()
  const off = -d.getTimezoneOffset()
  const sign = off >= 0 ? '+' : '-'
  const hh = String(Math.floor(Math.abs(off) / 60)).padStart(2, '0')
  const mm = String(Math.abs(off) % 60).padStart(2, '0')
  return `${localDate(d)}T${d.toTimeString().slice(0, 8)}${sign}${hh}:${mm}`
}

export function todayCount(attempts: Attempt[]): number {
  const t = localDate()
  return attempts.filter((a) => a.at.slice(0, 10) === t).length
}

/** Días consecutivos (terminando hoy o ayer) con al menos un intento. */
export function streak(attempts: Attempt[]): number {
  const days = new Set(attempts.map((a) => a.at.slice(0, 10)))
  const d = new Date()
  if (!days.has(localDate(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(localDate(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export const fmtTime = (ms: number) => {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
