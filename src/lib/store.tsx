import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { Attempt } from '../types'
import { load, normalize, save, type LastSession, type PersistedState, type Settings } from './storage'
import { ALL_QUESTIONS } from '../data'
import { visibleQuestions } from './selector'

type Action =
  | { type: 'record'; attempt: Attempt }
  | { type: 'recordMany'; attempts: Attempt[] }
  | { type: 'toggleFlag'; id: string }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'last'; last: LastSession }
  | { type: 'import'; data: unknown }
  | { type: 'reset' }

function applyAttempt(s: PersistedState, a: Attempt): PersistedState {
  const review = { ...s.review }
  let flagged = s.flagged
  if (!a.correct) review[a.questionId] = 0
  else if (a.questionId in review) {
    review[a.questionId]++
    if (review[a.questionId] >= 2) {
      delete review[a.questionId]
      flagged = flagged.filter((x) => x !== a.questionId)
    }
  }
  return { ...s, attempts: [...s.attempts, a], review, flagged }
}

function reducer(s: PersistedState, action: Action): PersistedState {
  switch (action.type) {
    case 'record':
      return applyAttempt(s, action.attempt)
    case 'recordMany':
      return action.attempts.reduce(applyAttempt, s)
    case 'toggleFlag': {
      const on = s.flagged.includes(action.id)
      const review = { ...s.review }
      if (on) {
        const last = [...s.attempts].reverse().find((a) => a.questionId === action.id)
        if (!last || last.correct) delete review[action.id]
        return { ...s, flagged: s.flagged.filter((x) => x !== action.id), review }
      }
      review[action.id] = 0
      return { ...s, flagged: [...s.flagged, action.id], review }
    }
    case 'settings':
      return { ...s, settings: { ...s.settings, ...action.patch } }
    case 'last':
      return { ...s, last: action.last }
    case 'import':
      return normalize(action.data)
    case 'reset':
      return normalize({ settings: s.settings })
  }
}

interface Ctx {
  state: PersistedState
  dispatch: React.Dispatch<Action>
  pool: typeof ALL_QUESTIONS
}

const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => {
    save(state)
  }, [state])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.settings.dark)
  }, [state.settings.dark])
  const pool = useMemo(() => visibleQuestions(ALL_QUESTIONS, state.settings.showUnverified), [state.settings.showUnverified])
  const value = useMemo(() => ({ state, dispatch, pool }), [state, pool])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Ctx {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('StoreProvider missing')
  return c
}
