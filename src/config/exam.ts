import type { Section } from '../types'

/**
 * Configuración del simulacro, según la estructura oficial de la PAEP Adaptativa
 * (Guía de estudio PAEP-AD, Taller PAEP 2026): 10 bloques, 2 h 45 min en total.
 * El número de preguntas por bloque es el oficial. Los minutos por bloque son
 * ESTIMADOS (la guía solo da el total); el bloque 10 (ensayo, 25 min) no se simula.
 * `topics` limita el bloque a esos temas; sin `topics` entra toda la sección.
 * El orden del arreglo es el orden de los bloques en el simulacro.
 */
export interface SimBlock {
  label: string
  section: Section
  questions: number
  minutes: number
  topics?: string[]
  /** Temas que se excluyen del bloque. */
  exclude?: string[]
}

export const SIMULACRO: SimBlock[] = [
  { label: 'Bloque 1 · Verbal', section: 'verbal', questions: 17, minutes: 15, topics: ['antónimos', 'completar oraciones', 'analogías'] },
  { label: 'Bloque 2 · Comprensión de textos', section: 'verbal', questions: 4, minutes: 8, topics: ['comprensión de lectura'] },
  { label: 'Bloque 3 · Análisis y comparación de textos', section: 'verbal', questions: 8, minutes: 14, topics: ['comparación de textos'] },
  { label: 'Bloque 4 · Cuantitativo', section: 'cuantitativo', questions: 27, minutes: 40 },
  { label: 'Bloque 5 · Habilidad cognitiva', section: 'integrado', questions: 17, minutes: 22 },
  { label: 'Bloque 6 · Redacción', section: 'redaccion', questions: 19, minutes: 15 },
  { label: 'Bloque 7 · Inglés: estructura', section: 'ingles', questions: 10, minutes: 8, exclude: ['reading comprehension'] },
  { label: 'Bloque 8 · Inglés: comprensión', section: 'ingles', questions: 4, minutes: 6, topics: ['reading comprehension'] },
  { label: 'Bloque 9 · Inglés: comprensión', section: 'ingles', questions: 4, minutes: 6, topics: ['reading comprehension'] },
]

/** Duración oficial del ensayo (bloque 10), en minutos. */
export const ESSAY_MINUTES = 25

/** Preguntas por ronda en modo Práctica. */
export const PRACTICE_ROUND = 20

/** Segundos tras los cuales el cronómetro se pone ámbar. */
export const SLOW_SECONDS = 90

/** Fecha del examen (YYYY-MM-DD); se puede cambiar en Ajustes. */
export const EXAM_DATE = '2026-12-10'

/** Aciertos seguidos para que una pregunta salga del repaso. */
export const REVIEW_STREAK = 2

/** Meta diaria de preguntas por defecto. */
export const DEFAULT_DAILY_GOAL = 40
