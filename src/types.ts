export type Section = 'verbal' | 'cuantitativo' | 'integrado' | 'redaccion' | 'ingles'

export const SECTIONS: { id: Section; name: string; short: string }[] = [
  { id: 'verbal', name: 'Razonamiento verbal', short: 'Verbal' },
  { id: 'cuantitativo', name: 'Razonamiento cuantitativo', short: 'Cuantitativo' },
  { id: 'integrado', name: 'Razonamiento integrado', short: 'Integrado' },
  { id: 'redaccion', name: 'Redacción', short: 'Redacción' },
  { id: 'ingles', name: 'Inglés', short: 'Inglés' },
]

export const sectionName = (s: Section) => SECTIONS.find((x) => x.id === s)?.name ?? s

export interface Question {
  id: string
  section: Section
  topic: string
  difficulty: 1 | 2 | 3
  prompt: string
  passage?: string
  options: string[]
  answer: number
  explanation: string
  tip?: string
  source: string
  verified: boolean
  /** Expresión JS que calcula la respuesta numérica (la usa scripts/verify-math.ts). */
  check?: string
}

export type Mode = 'practica' | 'simulacro' | 'repaso'

export interface Attempt {
  questionId: string
  correct: boolean
  chosen: number
  ms: number
  at: string
  mode: Mode
}
