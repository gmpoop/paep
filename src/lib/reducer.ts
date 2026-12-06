import type { Attempt } from '../types'
import { REVIEW_STREAK } from '../config/exam'
import { normalize, type LastSession, type PersistedState, type Settings, type SimRecord } from './storage'

export type Action =
  | { type: 'record'; attempt: Attempt }
  | { type: 'recordMany'; attempts: Attempt[] }
  | { type: 'toggleFlag'; id: string }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'last'; last: LastSession }
  | { type: 'sim'; sim: SimRecord }
  | { type: 'import'; data: unknown }
  | { type: 'reset' }

export function applyAttempt(s: PersistedState, a: Attempt): PersistedState {
  const review = { ...s.review }
  let flagged = s.flagged
  if (!a.correct) review[a.questionId] = 0
  else if (a.questionId in review) {
    review[a.questionId]++
    if (review[a.questionId] >= REVIEW_STREAK) {
      delete review[a.questionId]
      flagged = flagged.filter((x) => x !== a.questionId)
    }
  }
  return { ...s, attempts: [...s.attempts, a], review, flagged }
}

export function reducer(s: PersistedState, action: Action): PersistedState {
  switch (action.type) {
    case 'record':
      return applyAttempt(s, action.attempt)
    case 'recordMany':
      return action.attempts.reduce(applyAttempt, s)
    case 'toggleFlag': {
      const on = s.flagged.includes(action.id)
      const review = { ...s.review }
      if (on) {
        const last = s.attempts.findLast((a) => a.questionId === action.id)
        if (!last || last.correct) delete review[action.id]
        return { ...s, flagged: s.flagged.filter((x) => x !== action.id), review }
      }
      review[action.id] = 0
      return { ...s, flagged: [...s.flagged, action.id], review }
    }
    case 'settings':
      return { ...s, settings: { ...s.settings, ...action.patch } }
    case 'last':
      if (s.last && s.last.mode === action.last.mode && s.last.section === action.last.section && s.last.topic === action.last.topic) return s
      return { ...s, last: action.last }
    case 'sim':
      return { ...s, sims: [...s.sims, action.sim].slice(-50) }
    case 'import':
      return normalize(action.data)
    case 'reset':
      return normalize({ settings: s.settings })
  }
}
