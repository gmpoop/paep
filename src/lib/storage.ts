import type { Attempt, Mode, Section } from '../types'
import { DEFAULT_DAILY_GOAL, EXAM_DATE, PRACTICE_ROUND } from '../config/exam'

export interface LastSession {
  mode: 'practica' | 'repaso'
  section?: Section
  topic?: string
}

export interface Settings {
  showUnverified: boolean
  dailyGoal: number
  dark: boolean
  /** Fecha del examen (YYYY-MM-DD) para la cuenta regresiva. */
  examDate: string
  /** Preguntas por ronda de práctica. */
  roundSize: number
  /** Tamaño de letra: 0 normal, 1 grande, 2 muy grande, -1 pequeña. */
  fontScale: number
  /** true: tocar una opción la confirma al instante (sin botón Confirmar). */
  quickAnswer: boolean
}

/** Resultado resumido de un simulacro terminado. */
export interface SimRecord {
  at: string
  correct: number
  total: number
  ms: number
  sections: Partial<Record<Section, { correct: number; total: number }>>
}

export interface PersistedState {
  version: 1
  attempts: Attempt[]
  flagged: string[]
  /** Preguntas en repaso → aciertos consecutivos desde que entraron. */
  review: Record<string, number>
  settings: Settings
  last?: LastSession
  sims: SimRecord[]
}

const KEY = 'paep-trainer-v1'
const BACKUP_KEY = 'paep-trainer-v1-backup'

const prefersDark = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches

export const defaultSettings = (): Settings => ({
  showUnverified: false,
  dailyGoal: DEFAULT_DAILY_GOAL,
  dark: prefersDark(),
  examDate: EXAM_DATE,
  roundSize: PRACTICE_ROUND,
  fontScale: 0,
  quickAnswer: false,
})

export const emptyState = (): PersistedState => ({
  version: 1,
  attempts: [],
  flagged: [],
  review: {},
  settings: defaultSettings(),
  sims: [],
})

const MODES: Mode[] = ['practica', 'simulacro', 'repaso']
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const clampInt = (v: unknown, min: number, max: number, def: number) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def
}

function normAttempt(a: unknown): Attempt | null {
  if (!isObj(a) || typeof a.questionId !== 'string') return null
  return {
    questionId: a.questionId,
    correct: !!a.correct,
    chosen: typeof a.chosen === 'number' ? a.chosen : -1,
    ms: typeof a.ms === 'number' && Number.isFinite(a.ms) && a.ms >= 0 ? a.ms : 0,
    at: typeof a.at === 'string' ? a.at : new Date().toISOString(),
    mode: MODES.includes(a.mode as Mode) ? (a.mode as Mode) : 'practica',
  }
}

function normSettings(raw: unknown): Settings {
  const d = defaultSettings()
  if (!isObj(raw)) return d
  return {
    showUnverified: typeof raw.showUnverified === 'boolean' ? raw.showUnverified : d.showUnverified,
    dailyGoal: clampInt(raw.dailyGoal, 1, 1000, d.dailyGoal),
    dark: typeof raw.dark === 'boolean' ? raw.dark : d.dark,
    examDate: typeof raw.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.examDate) ? raw.examDate : d.examDate,
    roundSize: clampInt(raw.roundSize, 5, 100, d.roundSize),
    fontScale: clampInt(raw.fontScale, -1, 2, d.fontScale),
    quickAnswer: typeof raw.quickAnswer === 'boolean' ? raw.quickAnswer : d.quickAnswer,
  }
}

/** Normaliza datos desconocidos (localStorage o importación) a un estado válido. */
export function normalize(raw: unknown): PersistedState {
  const base = emptyState()
  if (!isObj(raw)) return base
  const review: Record<string, number> = {}
  if (isObj(raw.review)) for (const [k, v] of Object.entries(raw.review)) review[k] = clampInt(v, 0, 99, 0)
  const last = isObj(raw.last) && (raw.last.mode === 'practica' || raw.last.mode === 'repaso') ? (raw.last as unknown as LastSession) : undefined
  return {
    version: 1,
    attempts: Array.isArray(raw.attempts) ? raw.attempts.map(normAttempt).filter((a): a is Attempt => a !== null) : [],
    flagged: Array.isArray(raw.flagged) ? [...new Set(raw.flagged.filter((x): x is string => typeof x === 'string'))] : [],
    review,
    settings: normSettings(raw.settings),
    last,
    sims: Array.isArray(raw.sims) ? (raw.sims.filter((s) => isObj(s) && typeof s.total === 'number') as SimRecord[]) : [],
  }
}

let storageOk = true

export function load(): PersistedState {
  try {
    const txt = window.localStorage.getItem(KEY)
    if (txt) return normalize(JSON.parse(txt))
  } catch {
    // Datos corruptos: intenta la copia de respaldo antes de empezar de cero.
    try {
      const bak = window.localStorage.getItem(BACKUP_KEY)
      if (bak) return normalize(JSON.parse(bak))
    } catch {
      storageOk = false
    }
  }
  return emptyState()
}

let lastBackup = 0

export function save(state: PersistedState): boolean {
  try {
    const txt = JSON.stringify(state)
    window.localStorage.setItem(KEY, txt)
    // Copia de respaldo cada ~5 min por si la principal se corrompe.
    if (Date.now() - lastBackup > 5 * 60_000) {
      window.localStorage.setItem(BACKUP_KEY, txt)
      lastBackup = Date.now()
    }
    storageOk = true
  } catch {
    storageOk = false
  }
  return storageOk
}

export const isStorageOk = () => storageOk

/** Pide al navegador no borrar los datos (iOS/Safari los puede purgar si no). */
export function requestPersistence() {
  try {
    void navigator.storage?.persist?.()
  } catch {
    /* sin soporte */
  }
}
