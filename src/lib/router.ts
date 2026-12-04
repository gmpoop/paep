import { useEffect, useState } from 'react'

export interface Route {
  path: string
  params: URLSearchParams
}

const parse = (): Route => {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [path, qs] = h.split('?')
  return { path: path || '', params: new URLSearchParams(qs ?? '') }
}

export function useRoute(): Route {
  const [r, setR] = useState(parse)
  useEffect(() => {
    const on = () => setR(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}

export function navigate(path: string, params?: Record<string, string | undefined>) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params ?? {})) if (v) qs.set(k, v)
  const q = qs.toString()
  window.location.hash = `/${path}${q ? `?${q}` : ''}`
}

export const href = (path: string, params?: Record<string, string | undefined>) => {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params ?? {})) if (v) qs.set(k, v)
  const q = qs.toString()
  return `#/${path}${q ? `?${q}` : ''}`
}
