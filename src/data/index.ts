import type { Question } from '../types'
import verbal from './verbal.json'
import cuantitativo from './cuantitativo.json'
import integrado from './integrado.json'
import redaccion from './redaccion.json'
import ingles from './ingles.json'

export const ALL_QUESTIONS: Question[] = [
  ...(verbal as Question[]),
  ...(cuantitativo as Question[]),
  ...(integrado as Question[]),
  ...(redaccion as Question[]),
  ...(ingles as Question[]),
]

export const QUESTION_BY_ID: Map<string, Question> = new Map(ALL_QUESTIONS.map((q) => [q.id, q]))
