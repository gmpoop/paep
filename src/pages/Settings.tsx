import { useRef, useState, type ReactNode } from 'react'
import { useStore } from '../lib/store'
import { navigate } from '../lib/router'
import { useHotkeys } from '../lib/useHotkeys'
import { localDate } from '../lib/stats'
import { ALL_QUESTIONS } from '../data'

const FONT_LABELS: Record<number, string> = { [-1]: 'Chica', 0: 'Normal', 1: 'Grande', 2: 'Muy grande' }

export function Settings() {
  const { state, dispatch } = useStore()
  const [importText, setImportText] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const unverified = ALL_QUESTIONS.filter((q) => !q.verified).length
  const s = state.settings
  const set = (patch: Partial<typeof s>) => dispatch({ type: 'settings', patch })

  useHotkeys((e) => {
    if (e.key === 'Escape') navigate('')
  })

  const fileName = `paep-progreso-${localDate()}.json`
  const exported = () => JSON.stringify(state)

  const share = async () => {
    const file = new File([exported()], fileName, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Respaldo PAEP Trainer' })
        setMsg({ ok: true, text: 'Respaldo compartido.' })
        return
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
    download()
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([exported()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsg({ ok: true, text: `Descargado ${fileName}.` })
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exported())
      setMsg({ ok: true, text: 'Progreso copiado al portapapeles.' })
    } catch {
      setMsg({ ok: false, text: 'No se pudo copiar; usa «Guardar archivo».' })
    }
  }

  const importJson = (text: string) => {
    try {
      const data = JSON.parse(text)
      if (!data || !Array.isArray(data.attempts)) throw new Error()
      if (state.attempts.length > 0 && !window.confirm(`¿Reemplazar tu progreso actual (${state.attempts.length} intentos) por el importado (${data.attempts.length})?`)) return
      dispatch({ type: 'import', data })
      setImportText('')
      setMsg({ ok: true, text: `Importado: ${data.attempts.length} intentos.` })
    } catch {
      setMsg({ ok: false, text: 'El archivo o texto no es un respaldo válido.' })
    }
  }

  const btn = 'rounded-xl border border-slate-300 px-4 py-2.5 font-medium dark:border-slate-700'

  return (
    <div className="flex flex-col gap-6 pb-6">
      <h1 className="text-2xl font-bold">Ajustes</h1>

      <Group title="Examen y metas">
        <Row label="Fecha de la PAEP">
          <input
            type="date"
            value={s.examDate}
            onChange={(e) => e.target.value && set({ examDate: e.target.value })}
            className="rounded-lg border border-slate-300 bg-transparent px-2 py-1.5 dark:border-slate-700"
          />
        </Row>
        <Row label="Meta diaria">
          <Stepper value={s.dailyGoal} min={5} max={300} step={5} onChange={(v) => set({ dailyGoal: v })} suffix="preg." />
        </Row>
        <Row label="Preguntas por ronda">
          <Stepper value={s.roundSize} min={5} max={50} step={5} onChange={(v) => set({ roundSize: v })} />
        </Row>
      </Group>

      <Group title="Experiencia">
        <Toggle
          label="Respuesta rápida"
          hint="Tocar una opción la confirma al instante. Si está apagado, toca dos veces o usa Confirmar."
          checked={s.quickAnswer}
          onChange={(v) => set({ quickAnswer: v })}
        />
        <Toggle label="Modo oscuro" checked={s.dark} onChange={(v) => set({ dark: v })} />
        <Row label="Tamaño de letra">
          <div className="flex overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700" role="group" aria-label="Tamaño de letra">
            {[-1, 0, 1, 2].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={s.fontScale === v}
                aria-label={FONT_LABELS[v]}
                onClick={() => set({ fontScale: v })}
                className={`px-3 py-1.5 font-semibold ${s.fontScale === v ? 'bg-indigo-600 text-white' : ''}`}
                style={{ fontSize: `${0.8 + (v + 1) * 0.12}rem` }}
              >
                A
              </button>
            ))}
          </div>
        </Row>
        {unverified > 0 && (
          <Toggle
            label="Mostrar preguntas no verificadas"
          hint={`${unverified} en el banco`}
          checked={s.showUnverified}
            onChange={(v) => set({ showUnverified: v })}
          />
        )}
      </Group>

      <Group title="Respaldo del progreso">
        <p className="text-sm text-slate-500">
          El progreso vive en este dispositivo ({state.attempts.length} intentos). Guarda un respaldo para pasarlo a otro equipo o por si borras
          Safari.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={share} className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white">
            Guardar / compartir archivo
          </button>
          <button type="button" onClick={copy} className={btn}>
            Copiar texto
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className={btn}>
            Importar archivo…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json,text/plain"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) importJson(await f.text())
            }}
          />
        </div>
        <details>
          <summary className="text-sm text-slate-500">Pegar texto de respaldo</summary>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Pega aquí el JSON exportado (reemplaza el progreso actual)"
            className="mt-2 h-24 w-full rounded-lg border border-slate-300 bg-transparent p-2 font-mono text-xs dark:border-slate-700"
          />
          <button type="button" disabled={!importText} onClick={() => importJson(importText)} className={`${btn} mt-2 disabled:opacity-40`}>
            Importar texto
          </button>
        </details>
        {msg && (
          <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
            {msg.text}
          </p>
        )}
      </Group>

      <Group title="Zona de peligro">
        <button
          type="button"
          onClick={() => {
            if (confirmReset) {
              dispatch({ type: 'reset' })
              setConfirmReset(false)
              setMsg({ ok: true, text: 'Progreso borrado.' })
            } else {
              setConfirmReset(true)
              setTimeout(() => setConfirmReset(false), 4000)
            }
          }}
          className="self-start rounded-xl border border-rose-400 px-4 py-2.5 text-rose-600"
        >
          {confirmReset ? 'Toca otra vez para borrar TODO' : 'Borrar todo el progreso'}
        </button>
      </Group>

      <p className="text-center text-xs text-slate-400">
        PAEP Trainer · {ALL_QUESTIONS.length} preguntas · funciona sin conexión
      </p>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">{title}</h2>
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">{children}</div>
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      {children}
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span>
        <span className="block">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-indigo-600 peer-focus-visible:outline-2 peer-focus-visible:outline-indigo-500 after:absolute after:top-0.5 after:left-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 dark:bg-slate-700"
      />
    </label>
  )
}

function Stepper({ value, min, max, step, onChange, suffix }: { value: number; min: number; max: number; step: number; onChange: (v: number) => void; suffix?: string }) {
  const b = 'h-9 w-9 rounded-lg border border-slate-300 text-lg font-bold disabled:opacity-30 dark:border-slate-700'
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Menos" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} className={b}>
        −
      </button>
      <span className="min-w-[3.5rem] text-center tabular-nums" aria-live="polite">
        {value} {suffix}
      </span>
      <button type="button" aria-label="Más" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} className={b}>
        +
      </button>
    </div>
  )
}
