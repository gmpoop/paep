import type { Attempt, Question, Section } from '../types'

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function visibleQuestions(all: Question[], showUnverified: boolean): Question[] {
  return showUnverified ? all : all.filter((q) => q.verified)
}

interface History {
  seen: boolean
  lastCorrect: boolean
  correct: number
  total: number
  /** Marca de tiempo (ms) del último intento. */
  lastAt: number
}

export function historyMap(attempts: Attempt[]): Map<string, History> {
  const m = new Map<string, History>()
  for (const a of attempts) {
    const h = m.get(a.questionId) ?? { seen: false, lastCorrect: false, correct: 0, total: 0, lastAt: 0 }
    h.seen = true
    h.lastCorrect = a.correct
    h.total++
    if (a.correct) h.correct++
    const t = Date.parse(a.at)
    if (!Number.isNaN(t) && t > h.lastAt) h.lastAt = t
    m.set(a.questionId, h)
  }
  return m
}

/**
 * Ordena por prioridad de estudio:
 * 1. No vistas (obligatorio: siempre primero; de menor a mayor dificultad).
 * 2. Falladas la última vez (las vistas hace más tiempo primero).
 * 3. Resto: las vistas hace más tiempo primero; a igualdad, menor tasa de acierto.
 * Los pasajes se agrupan dentro de cada nivel, así una pregunta vista nunca
 * se adelanta a una no vista.
 */
export function prioritize(list: Question[], hist: Map<string, History>): Question[] {
  const unseen: Question[] = []
  const failed: Question[] = []
  const rest: Question[] = []
  for (const q of shuffle(list)) {
    const h = hist.get(q.id)
    if (!h) unseen.push(q)
    else if (!h.lastCorrect) failed.push(q)
    else rest.push(q)
  }
  unseen.sort((a, b) => a.difficulty - b.difficulty)
  failed.sort((a, b) => hist.get(a.id)!.lastAt - hist.get(b.id)!.lastAt)
  rest.sort((a, b) => {
    const ha = hist.get(a.id)!
    const hb = hist.get(b.id)!
    return ha.lastAt - hb.lastAt || ha.correct / ha.total - hb.correct / hb.total
  })
  return [...groupPassages(unseen), ...groupPassages(failed), ...groupPassages(rest)]
}

/** Cola de práctica: no vistas siempre primero (ver `prioritize`). */
export function practiceQueue(
  pool: Question[],
  attempts: Attempt[],
  opts: { section?: Section; topic?: string; limit: number },
): Question[] {
  const filtered = pool.filter(
    (q) => (!opts.section || q.section === opts.section) && (!opts.topic || q.topic === opts.topic),
  )
  return prioritize(filtered, historyMap(attempts)).slice(0, opts.limit)
}

/** Reagrupa preguntas que comparten pasaje para que salgan consecutivas. */
export function groupPassages(list: Question[]): Question[] {
  const out: Question[] = []
  const used = new Set<string>()
  for (const q of list) {
    if (used.has(q.id)) continue
    if (q.passage) {
      for (const p of list) {
        if (!used.has(p.id) && p.passage === q.passage) {
          out.push(p)
          used.add(p.id)
        }
      }
    } else {
      out.push(q)
      used.add(q.id)
    }
  }
  return out
}

export function reviewQueue(pool: Question[], review: Record<string, number>): Question[] {
  return groupPassages(shuffle(pool.filter((q) => q.id in review)))
}

/** Preguntas que puede usar un bloque del simulacro (sección + filtro de temas). */
export function blockPool(pool: Question[], b: { section: Section; topics?: string[]; exclude?: string[] }): Question[] {
  return pool.filter(
    (q) => q.section === b.section && (!b.topics || b.topics.includes(q.topic)) && !(b.exclude ?? []).includes(q.topic),
  )
}

/**
 * Selección para un bloque del simulacro: primero preguntas no vistas, luego
 * las falladas y las vistas hace más tiempo; el orden final se mezcla.
 * `used` evita repetir preguntas entre bloques de la misma sección
 * (y se actualiza con las elegidas).
 */
export function simulacroBlock(
  pool: Question[],
  b: { section: Section; questions: number; topics?: string[]; exclude?: string[] },
  used: Set<string> = new Set(),
  attempts: Attempt[] = [],
): Question[] {
  const ranked = prioritize(
    blockPool(pool, b).filter((q) => !used.has(q.id)),
    historyMap(attempts),
  ).slice(0, b.questions)
  const picked = groupPassages(shuffle(ranked))
  for (const q of picked) used.add(q.id)
  return picked
}
