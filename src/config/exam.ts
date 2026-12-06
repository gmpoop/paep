import type { Section } from '../types'

/**
 * Configuración del simulacro. Valores de ejemplo, NO oficiales:
 * ajústalos con el material oficial de la PAEP.
 * El orden del arreglo es el orden de los bloques en el simulacro.
 */
export interface SimBlock {
  section: Section
  questions: number
  minutes: number
}

export const SIMULACRO: SimBlock[] = [
  { section: 'verbal', questions: 10, minutes: 12 },
  { section: 'cuantitativo', questions: 10, minutes: 15 },
  { section: 'integrado', questions: 8, minutes: 12 },
  { section: 'redaccion', questions: 8, minutes: 8 },
  { section: 'ingles', questions: 8, minutes: 8 },
]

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
