import type { Attempt, Section } from '../types'
import { DEFAULT_DAILY_GOAL } from '../config/exam'

export interface LastSession {
  mode: 'practica' | 'repaso'
  section?: Section
  topic?: string
}

export interface Settings {
  showUnverified: boolean
  dailyGoal: number
  dark: boolean
}

export interface PersistedState {
  version: 1
  attempts: Attempt[]
  flagged: string[]
  /** Preguntas en repaso → aciertos consecutivos desde que entraron. */
  review: Record<string, number>
  settings: Settings
  last?: LastSession
}

const KEY = 'paep-trainer-v1'

export const emptyState = (): PersistedState => ({
  version: 1,
  attempts: [],
  flagged: [],
  review: {},
  settings: {
    showUnverified: false,
    dailyGoal: DEFAULT_DAILY_GOAL,
    dark: typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  },
})

/** Normaliza datos desconocidos (localStorage o importación) a un estado válido. */
export function normalize(raw: unknown): PersistedState {
  const base = emptyState()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<PersistedState>
  return {
    version: 1,
    attempts: Array.isArray(r.attempts) ? r.attempts.filter((a) => a && typeof a.questionId === 'string') : [],
    flagged: Array.isArray(r.flagged) ? r.flagged.filter((x) => typeof x === 'string') : [],
    review: r.review && typeof r.review === 'object' ? r.review : {},
    settings: { ...base.settings, ...(r.settings ?? {}) },
    last: r.last,
  }
}

let storageOk = true

export function load(): PersistedState {
  try {
    const txt = window.localStorage.getItem(KEY)
    return txt ? normalize(JSON.parse(txt)) : emptyState()
  } catch {
    storageOk = false
    return emptyState()
  }
}

export function save(state: PersistedState): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state))
    storageOk = true
  } catch {
    storageOk = false
  }
  return storageOk
}

export const isStorageOk = () => storageOk
