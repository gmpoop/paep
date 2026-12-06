import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { load, requestPersistence, save } from './storage'
import { reducer, type Action } from './reducer'
import type { PersistedState } from './storage'
import { ALL_QUESTIONS } from '../data'
import { visibleQuestions } from './selector'

interface Ctx {
  state: PersistedState
  dispatch: React.Dispatch<Action>
  pool: typeof ALL_QUESTIONS
}

const StoreCtx = createContext<Ctx | null>(null)

const FONT_SCALE: Record<number, string> = { [-1]: '15px', 0: '', 1: '19px', 2: '21px' }

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => {
    save(state)
  }, [state])
  useEffect(() => {
    requestPersistence()
  }, [])
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', state.settings.dark)
    root.style.colorScheme = state.settings.dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.settings.dark ? '#020617' : '#f8fafc')
  }, [state.settings.dark])
  useEffect(() => {
    document.documentElement.style.fontSize = FONT_SCALE[state.settings.fontScale] ?? ''
  }, [state.settings.fontScale])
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
