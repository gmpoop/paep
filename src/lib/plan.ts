import type { Question } from '../types'
import { SECTIONS } from '../types'
import type { PersistedState } from './storage'
import { byTopic, daysUntil, localDate } from './stats'
import { href } from './router'

export interface PlanItem {
  id: string
  icon: string
  title: string
  sub: string
  to: string
}

/** Sugerencias concretas para la sesión de hoy, en orden de prioridad (máx. 3). */
export function todayPlan(state: PersistedState, pool: Question[], byId: Map<string, Question>): PlanItem[] {
  const items: PlanItem[] = []
  const days = daysUntil(state.settings.examDate)
  const reviewN = Object.keys(state.review).filter((id) => byId.has(id)).length

  if (days === 0) {
    items.push({ id: 'exam', icon: '🎯', title: 'Hoy es el examen', sub: 'Lee el formulario y tus errores con calma; nada nuevo.', to: href('errores') })
  }
  if (reviewN > 0) {
    items.push({ id: 'review', icon: '🔁', title: `Repasa ${reviewN} error${reviewN === 1 ? '' : 'es'}`, sub: 'Salen del repaso al acertarlos 2 veces', to: href('repaso') })
  }
  const weak = byTopic(state.attempts, pool, byId).find((t) => t.total >= 3 && t.pct < 70)
  if (weak) {
    items.push({
      id: 'weak',
      icon: '🎯',
      title: `Refuerza «${weak.topic}»`,
      sub: `${SECTIONS.find((s) => s.id === weak.section)?.short} · ${weak.pct}% de aciertos`,
      to: href('practica', { section: weak.section, topic: weak.topic }),
    })
  }
  const seen = new Set(state.attempts.map((a) => a.questionId))
  const coverage = SECTIONS.map((s) => {
    const qs = pool.filter((q) => q.section === s.id)
    return { s, left: qs.filter((q) => !seen.has(q.id)).length, n: qs.length }
  })
    .filter((c) => c.left > 0)
    .sort((a, b) => b.left / b.n - a.left / a.n)
  if (coverage[0]) {
    const c = coverage[0]
    items.push({ id: 'new', icon: '🆕', title: `Preguntas nuevas de ${c.s.short}`, sub: `${c.left} sin ver de ${c.n}`, to: href('practica', { section: c.s.id }) })
  }
  const today = localDate()
  const simToday = state.sims.some((s) => s.at.slice(0, 10) === today)
  if (days > 0 && days <= 4 && !simToday) {
    items.push({ id: 'sim', icon: '⏱️', title: 'Haz un simulacro', sub: 'Practica el ritmo con tiempo límite', to: href('simulacro') })
  }
  return items.slice(0, 3)
}
