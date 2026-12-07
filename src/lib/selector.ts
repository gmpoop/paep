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
}

export function historyMap(attempts: Attempt[]): Map<string, History> {
  const m = new Map<string, History>()
  for (const a of attempts) {
    const h = m.get(a.questionId) ?? { seen: false, lastCorrect: false, correct: 0, total: 0 }
    h.seen = true
    h.lastCorrect = a.correct
    h.total++
    if (a.correct) h.correct++
    m.set(a.questionId, h)
  }
  return m
}

/**
 * Cola de práctica: primero no vistas, luego falladas (última vez mal),
 * luego el resto ordenado por menor tasa de acierto.
 * Las preguntas de un mismo pasaje se mantienen juntas.
 */
export function practiceQueue(
  pool: Question[],
  attempts: Attempt[],
  opts: { section?: Section; topic?: string; limit: number },
): Question[] {
  const hist = historyMap(attempts)
  const filtered = pool.filter(
    (q) => (!opts.section || q.section === opts.section) && (!opts.topic || q.topic === opts.topic),
  )
  const unseen: Question[] = []
  const failed: Question[] = []
  const rest: Question[] = []
  for (const q of shuffle(filtered)) {
    const h = hist.get(q.id)
    if (!h) unseen.push(q)
    else if (!h.lastCorrect) failed.push(q)
    else rest.push(q)
  }
  rest.sort((a, b) => {
    const ha = hist.get(a.id)!
    const hb = hist.get(b.id)!
    return ha.correct / ha.total - hb.correct / hb.total
  })
  unseen.sort((a, b) => a.difficulty - b.difficulty)
  return groupPassages([...unseen, ...failed, ...rest]).slice(0, opts.limit)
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
 * Selección aleatoria para un bloque del simulacro. `used` evita repetir preguntas
 * entre bloques de la misma sección (y se actualiza con las elegidas).
 */
export function simulacroBlock(
  pool: Question[],
  b: { section: Section; questions: number; topics?: string[]; exclude?: string[] },
  used: Set<string> = new Set(),
): Question[] {
  const picked = groupPassages(shuffle(blockPool(pool, b).filter((q) => !used.has(q.id)))).slice(0, b.questions)
  for (const q of picked) used.add(q.id)
  return picked
}
