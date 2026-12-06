import { useState } from 'react'
import { useStore } from '../lib/store'
import { navigate } from '../lib/router'
import { useHotkeys } from '../lib/useHotkeys'
import { ALL_QUESTIONS } from '../data'

export function Settings() {
  const { state, dispatch } = useStore()
  const [importText, setImportText] = useState('')
  const [msg, setMsg] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const exported = JSON.stringify(state)
  const unverified = ALL_QUESTIONS.filter((q) => !q.verified).length

  useHotkeys((e) => {
    if (e.key === 'Escape') navigate('')
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exported)
      setMsg('Progreso copiado al portapapeles.')
    } catch {
      setMsg('No se pudo copiar; selecciona el texto y cópialo a mano.')
    }
  }

  const doImport = () => {
    try {
      const data = JSON.parse(importText)
      if (!data || !Array.isArray(data.attempts)) throw new Error()
      dispatch({ type: 'import', data })
      setImportText('')
      setMsg(`Importado: ${data.attempts.length} intentos.`)
    } catch {
      setMsg('JSON inválido.')
    }
  }

  return (
    <div className="flex flex-col gap-6 pb-16">
      <h1 className="text-2xl font-bold">Ajustes</h1>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={state.settings.showUnverified}
          onChange={(e) => dispatch({ type: 'settings', patch: { showUnverified: e.target.checked } })}
        />
        Mostrar preguntas no verificadas ({unverified} en el banco)
      </label>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={state.settings.dark}
          onChange={(e) => dispatch({ type: 'settings', patch: { dark: e.target.checked } })}
        />
        Modo oscuro
      </label>

      <label className="flex items-center gap-3">
        Meta diaria
        <input
          type="number"
          min={1}
          className="w-24 rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700"
          value={state.settings.dailyGoal}
          onChange={(e) => dispatch({ type: 'settings', patch: { dailyGoal: Math.max(1, Number(e.target.value) || 1) } })}
        />
        preguntas
      </label>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Exportar progreso</h2>
        <textarea readOnly value={exported} className="h-24 rounded border border-slate-300 bg-transparent p-2 font-mono text-xs dark:border-slate-700" />
        <button type="button" onClick={copy} className="self-start rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white">
          Copiar
        </button>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Importar progreso</h2>
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder="Pega aquí el JSON exportado (reemplaza el progreso actual)"
          className="h-24 rounded border border-slate-300 bg-transparent p-2 font-mono text-xs dark:border-slate-700"
        />
        <button type="button" disabled={!importText} onClick={doImport} className="self-start rounded-lg border border-slate-300 px-4 py-2 disabled:opacity-40 dark:border-slate-700">
          Importar
        </button>
      </section>

      {msg && <p className="text-sm text-indigo-600">{msg}</p>}

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Borrar progreso</h2>
        <button
          type="button"
          onClick={() => {
            if (confirmReset) {
              dispatch({ type: 'reset' })
              setConfirmReset(false)
              setMsg('Progreso borrado.')
            } else setConfirmReset(true)
          }}
          className="self-start rounded-lg border border-rose-400 px-4 py-2 text-rose-600"
        >
          {confirmReset ? 'Pulsa otra vez para confirmar' : 'Borrar todo'}
        </button>
      </section>
    </div>
  )
}
