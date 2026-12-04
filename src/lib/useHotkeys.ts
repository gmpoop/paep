import { useEffect, useRef } from 'react'

/** Atajos globales; ignora cuando el foco está en un campo de texto. */
export function useHotkeys(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler)
  useEffect(() => {
    ref.current = handler
  })
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      ref.current(e)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
}

/** Devuelve el índice de opción para teclas 1–5 / A–E, o null. */
export function optionKey(e: KeyboardEvent, n: number): number | null {
  const k = e.key.toLowerCase()
  let i = -1
  if (k >= '1' && k <= '5') i = Number(k) - 1
  else if (k >= 'a' && k <= 'e' && k.length === 1) i = k.charCodeAt(0) - 97
  return i >= 0 && i < n ? i : null
}
