import { LESSONS } from '../data/aprende'
import { Md } from '../lib/markdown'
import { href, navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { useHotkeys } from '../lib/useHotkeys'
import type { Question } from '../types'

/** Aprende fácil: fórmulas cuantitativas explicadas sobre los ejercicios de la app. */
export function Aprende({ tema }: { tema?: string }) {
  const i = LESSONS.findIndex((l) => l.id === tema)
  useHotkeys((e) => {
    if (e.key === 'Escape') navigate(i >= 0 ? 'aprende' : '')
    if (i < 0) return
    if (e.key === 'ArrowRight' && LESSONS[i + 1]) navigate('aprende', { tema: LESSONS[i + 1].id })
    if (e.key === 'ArrowLeft' && LESSONS[i - 1]) navigate('aprende', { tema: LESSONS[i - 1].id })
  })
  return i >= 0 ? <LessonView i={i} /> : <LessonList />
}

function LessonList() {
  const { pool } = useStore()
  return (
    <div className="flex flex-col gap-4 pb-6">
      <div>
        <h1 className="text-2xl font-bold">Aprende fácil · Cuantitativo</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Cada fórmula en lenguaje sencillo: qué es, por qué funciona, cuándo usarla y ejemplos paso a paso. Al final de cada tema
          están los ejercicios de la app resueltos con esa fórmula.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {LESSONS.map((l) => {
          const n = l.topic ? pool.filter((q) => q.section === 'cuantitativo' && q.topic === l.topic).length : 0
          return (
            <li key={l.id}>
              <a
                href={href('aprende', { tema: l.id })}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="text-2xl" aria-hidden="true">
                  {l.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{l.title}</span>
                  <span className="block text-sm text-slate-500">{l.sub}</span>
                </span>
                {n > 0 && <span className="shrink-0 text-xs text-slate-400">{n} ejercicios</span>}
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function LessonView({ i }: { i: number }) {
  const { pool } = useStore()
  const l = LESSONS[i]
  const prev = LESSONS[i - 1]
  const next = LESSONS[i + 1]
  const qs = l.topic ? pool.filter((q) => q.section === 'cuantitativo' && q.topic === l.topic).sort((a, b) => a.difficulty - b.difficulty) : []
  return (
    <div className="flex flex-col gap-4 pb-16">
      <a href={href('aprende')} className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
        ← Todos los temas
      </a>
      <Md text={l.body} className="aprende leading-relaxed" />

      {qs.length > 0 && (
        <section aria-labelledby="ej-h" className="flex flex-col gap-3">
          <h2 id="ej-h" className="mt-4 border-b border-slate-200 pb-1 text-xl font-bold dark:border-slate-800">
            📝 Los ejercicios de la app, explicados
          </h2>
          <p className="text-slate-600 dark:text-slate-400">Intenta cada uno antes de abrir la solución.</p>
          {qs.map((q, n) => (
            <Exercise key={q.id} q={q} n={n + 1} />
          ))}
          <a
            href={href('practica', { section: 'cuantitativo', topic: l.topic })}
            className="mt-2 rounded-2xl bg-indigo-600 p-3.5 text-center font-semibold text-white transition active:scale-[0.99]"
          >
            Practicar {l.title.toLowerCase()} ahora
          </a>
        </section>
      )}

      <nav aria-label="Otros temas" className="mt-2 grid grid-cols-2 gap-2">
        {prev ? (
          <a href={href('aprende', { tema: prev.id })} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
            ← {prev.title}
          </a>
        ) : (
          <span />
        )}
        {next && (
          <a href={href('aprende', { tema: next.id })} className="rounded-xl border border-slate-200 p-3 text-right text-sm dark:border-slate-800">
            {next.title} →
          </a>
        )}
      </nav>
    </div>
  )
}

const DIFF = ['', 'Fácil', 'Media', 'Difícil']

function Exercise({ q, n }: { q: Question; n: number }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="mb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">
        Ejercicio {n} · {DIFF[q.difficulty]}
      </p>
      <Md text={q.prompt} className="font-medium" />
      <ol className="mt-2 flex flex-col gap-1 text-[0.95rem]">
        {q.options.map((o, k) => (
          <li key={k} className="flex gap-2">
            <span className="font-semibold text-slate-400">{String.fromCharCode(65 + k)})</span>
            <Md text={o} inline />
          </li>
        ))}
      </ol>
      <details className="mt-3">
        <summary className="font-semibold text-indigo-600 dark:text-indigo-400">Ver solución paso a paso</summary>
        <div className="mt-2 rounded-xl border-l-4 border-emerald-500 bg-emerald-50 p-3 dark:bg-emerald-950/40">
          <p className="mb-1 font-bold text-emerald-700 dark:text-emerald-400">
            Respuesta: {String.fromCharCode(65 + q.answer)}) <Md text={q.options[q.answer]} inline />
          </p>
          <Md text={q.explanation} />
          {q.tip && (
            <p className="mt-2 text-[0.95rem]">
              <span className="font-semibold">📐 Fórmula: </span>
              <Md text={q.tip} inline />
            </p>
          )}
        </div>
      </details>
    </article>
  )
}
