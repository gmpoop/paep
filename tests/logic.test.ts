import { describe, expect, it } from 'vitest'
import { normalize, emptyState } from '../src/lib/storage'
import { reducer } from '../src/lib/reducer'
import { dailySeries, daysUntil, overall, streak } from '../src/lib/stats'
import { blockPool, groupPassages, practiceQueue, simulacroBlock } from '../src/lib/selector'
import { SIMULACRO } from '../src/config/exam'
import { todayPlan } from '../src/lib/plan'
import { ALL_QUESTIONS, QUESTION_BY_ID } from '../src/data'
import type { Attempt } from '../src/types'

const att = (questionId: string, correct: boolean, at = '2026-12-05T10:00:00-06:00'): Attempt => ({
  questionId,
  correct,
  chosen: correct ? 0 : 1,
  ms: 1000,
  at,
  mode: 'practica',
})

describe('normalize (progreso guardado)', () => {
  it('conserva el progreso de la versión anterior y completa los ajustes nuevos', () => {
    const legacy = {
      version: 1,
      attempts: [att('a', true), att('b', false)],
      flagged: ['b'],
      review: { b: 0 },
      settings: { showUnverified: true, dailyGoal: 30, dark: true },
      last: { mode: 'practica', section: 'verbal' },
    }
    const s = normalize(legacy)
    expect(s.attempts).toHaveLength(2)
    expect(s.review).toEqual({ b: 0 })
    expect(s.flagged).toEqual(['b'])
    expect(s.settings).toMatchObject({ showUnverified: true, dailyGoal: 30, dark: true, quickAnswer: false, fontScale: 0 })
    expect(s.settings.examDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(s.sims).toEqual([])
    expect(s.last).toEqual({ mode: 'practica', section: 'verbal' })
  })

  it('descarta basura sin romper', () => {
    const s = normalize({ attempts: [null, 5, { questionId: 'x', correct: 1, ms: -3 }], review: { x: 'hola' }, settings: { dailyGoal: 'abc', roundSize: 9999 } })
    expect(s.attempts).toHaveLength(1)
    expect(s.attempts[0]).toMatchObject({ questionId: 'x', correct: true, ms: 0, mode: 'practica' })
    expect(s.review).toEqual({ x: 0 })
    expect(s.settings.roundSize).toBe(100)
    expect(normalize('nada')).toEqual(emptyState())
  })
})

describe('reducer', () => {
  it('una pregunta sale del repaso tras 2 aciertos seguidos', () => {
    let s = emptyState()
    s = reducer(s, { type: 'record', attempt: att('q', false) })
    expect(s.review).toEqual({ q: 0 })
    s = reducer(s, { type: 'record', attempt: att('q', true) })
    expect(s.review).toEqual({ q: 1 })
    s = reducer(s, { type: 'record', attempt: att('q', false) })
    expect(s.review).toEqual({ q: 0 })
    s = reducer(s, { type: 'record', attempt: att('q', true) })
    s = reducer(s, { type: 'record', attempt: att('q', true) })
    expect(s.review).toEqual({})
    expect(s.attempts).toHaveLength(5)
  })

  it('marcar y desmarcar', () => {
    let s = reducer(emptyState(), { type: 'toggleFlag', id: 'q' })
    expect(s.flagged).toEqual(['q'])
    expect(s.review).toEqual({ q: 0 })
    s = reducer(s, { type: 'toggleFlag', id: 'q' })
    expect(s.flagged).toEqual([])
    expect(s.review).toEqual({})
  })

  it('desmarcar una pregunta fallada la deja en repaso', () => {
    let s = reducer(emptyState(), { type: 'record', attempt: att('q', false) })
    s = reducer(s, { type: 'toggleFlag', id: 'q' })
    s = reducer(s, { type: 'toggleFlag', id: 'q' })
    expect(s.review).toEqual({ q: 0 })
  })

  it('no cambia el estado si la última sesión es la misma', () => {
    const s = reducer(emptyState(), { type: 'last', last: { mode: 'practica', section: 'verbal' } })
    expect(reducer(s, { type: 'last', last: { mode: 'practica', section: 'verbal' } })).toBe(s)
  })

  it('guarda como máximo 50 simulacros', () => {
    let s = emptyState()
    for (let i = 0; i < 55; i++) s = reducer(s, { type: 'sim', sim: { at: String(i), correct: 1, total: 2, ms: 1, sections: {} } })
    expect(s.sims).toHaveLength(50)
    expect(s.sims[0].at).toBe('5')
  })

  it('borrar progreso conserva los ajustes', () => {
    let s = reducer(emptyState(), { type: 'settings', patch: { dailyGoal: 77 } })
    s = reducer(s, { type: 'record', attempt: att('q', false) })
    s = reducer(s, { type: 'reset' })
    expect(s.attempts).toEqual([])
    expect(s.settings.dailyGoal).toBe(77)
  })
})

describe('estadísticas', () => {
  it('daysUntil cuenta días naturales', () => {
    const now = new Date(2026, 11, 5, 23, 30)
    expect(daysUntil('2026-12-10', now)).toBe(5)
    expect(daysUntil('2026-12-05', now)).toBe(0)
    expect(daysUntil('2026-12-04', now)).toBe(-1)
  })

  it('dailySeries agrupa por día local', () => {
    const today = new Date(2026, 11, 5, 12)
    const s = dailySeries([att('a', true, '2026-12-05T08:00:00-06:00'), att('b', false, '2026-12-05T09:00:00-06:00'), att('c', true, '2026-12-03T09:00:00-06:00')], 3, today)
    expect(s.map((d) => d.date)).toEqual(['2026-12-03', '2026-12-04', '2026-12-05'])
    expect(s.map((d) => d.total)).toEqual([1, 0, 2])
    expect(s[2].correct).toBe(1)
  })

  it('overall y streak', () => {
    expect(overall([att('a', true), att('a', false)])).toMatchObject({ pct: 50, total: 2, distinct: 1, avgMs: 1000 })
    expect(streak([])).toBe(0)
  })
})

describe('selector', () => {
  it('practiceQueue prioriza no vistas y respeta el límite', () => {
    const pool = ALL_QUESTIONS.filter((q) => q.section === 'cuantitativo')
    const seenIds = pool.slice(0, pool.length - 3).map((q) => q.id)
    const q = practiceQueue(pool, seenIds.map((id) => att(id, true)), { limit: 3 })
    expect(q).toHaveLength(3)
    for (const x of q) expect(seenIds).not.toContain(x.id)
  })

  it('una no vista siempre sale antes que cualquier vista (también con pasajes)', () => {
    const pool = ALL_QUESTIONS.filter((q) => q.section === 'verbal')
    // Ve la mitad de cada pasaje y la mitad de las sueltas.
    const seenIds = pool.filter((_, i) => i % 2 === 0).map((q) => q.id)
    const seen = new Set(seenIds)
    for (let r = 0; r < 20; r++) {
      const q = practiceQueue(pool, seenIds.map((id) => att(id, true)), { limit: 999 })
      const firstSeen = q.findIndex((x) => seen.has(x.id))
      expect(q.slice(firstSeen).some((x) => !seen.has(x.id))).toBe(false)
      expect(firstSeen).toBe(pool.length - seenIds.length)
    }
  })

  it('con todo visto, repite primero falladas y luego las vistas hace más tiempo', () => {
    const pool = ALL_QUESTIONS.filter((q) => q.section === 'cuantitativo').slice(0, 4)
    const [a, b, c, d] = pool.map((q) => q.id)
    const attempts = [
      att(a, true, '2026-12-01T10:00:00Z'),
      att(b, true, '2026-12-05T10:00:00Z'),
      att(c, false, '2026-12-06T10:00:00Z'),
      att(d, true, '2026-12-03T10:00:00Z'),
    ]
    expect(practiceQueue(pool, attempts, { limit: 4 }).map((q) => q.id)).toEqual([c, a, d, b])
  })

  it('el simulacro usa primero preguntas no vistas', () => {
    const b = SIMULACRO.find((x) => x.section === 'cuantitativo')!
    const all = blockPool(ALL_QUESTIONS, b)
    const unseen = all.slice(0, b.questions).map((q) => q.id)
    const attempts = all.slice(b.questions).map((q) => att(q.id, true))
    const ids = simulacroBlock(ALL_QUESTIONS, b, new Set(), attempts).map((q) => q.id)
    expect(ids.sort()).toEqual([...unseen].sort())
  })

  it('las preguntas de un mismo pasaje salen juntas', () => {
    const withPassage = ALL_QUESTIONS.filter((q) => q.passage)
    const out = groupPassages([...withPassage].reverse())
    for (let i = 1; i < out.length; i++) {
      if (out[i].passage !== out[i - 1].passage) {
        expect(out.slice(i).some((q) => q.passage === out[i - 1].passage)).toBe(false)
      }
    }
  })
})

describe('plan de hoy', () => {
  it('sugiere repasar errores primero', () => {
    const q = ALL_QUESTIONS[0]
    const s = reducer(emptyState(), { type: 'record', attempt: att(q.id, false) })
    const plan = todayPlan(s, ALL_QUESTIONS, QUESTION_BY_ID)
    expect(plan[0].id).toBe('review')
    expect(plan.length).toBeLessThanOrEqual(3)
  })
})

describe('simulacro (estructura oficial PAEP-AD)', () => {
  it('tiene 9 bloques con 110 preguntas en total', () => {
    expect(SIMULACRO).toHaveLength(9)
    expect(SIMULACRO.reduce((n, b) => n + b.questions, 0)).toBe(110)
  })
  it('el banco alcanza para cada bloque', () => {
    for (const b of SIMULACRO) expect(blockPool(ALL_QUESTIONS, b).length, b.label).toBeGreaterThanOrEqual(b.questions)
  })
  it('no repite preguntas entre bloques', () => {
    const used = new Set<string>()
    const ids = SIMULACRO.flatMap((b) => simulacroBlock(ALL_QUESTIONS, b, used).map((q) => q.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('Aprende fácil', () => {
  it('cada tema cuantitativo del banco tiene su lección y cada lección apunta a un tema real', async () => {
    const { LESSONS, LESSON_BY_TOPIC } = await import('../src/data/aprende')
    const topics = new Set(ALL_QUESTIONS.filter((q) => q.section === 'cuantitativo').map((q) => q.topic))
    for (const t of topics) expect(LESSON_BY_TOPIC.has(t), t).toBe(true)
    for (const l of LESSONS) {
      if (l.topic) expect(topics.has(l.topic), l.id).toBe(true)
      expect(l.body.length).toBeGreaterThan(200)
    }
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
  })
})
