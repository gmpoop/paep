/**
 * npm run verify-math — recalcula la respuesta de cada pregunta con campo `check`
 * (expresión JS; puede usar funciones de Math: sqrt, pow, PI, round…) y verifica
 * que coincida con el valor de la opción marcada como correcta y con ninguna otra.
 */
import { loadBank } from './bank.ts'

const MATH = Object.getOwnPropertyNames(Math) as string[]
const MATH_VALUES = MATH.map((k) => (Math as unknown as Record<string, unknown>)[k])

export function evalCheck(expr: string): number {
  // eslint-disable-next-line no-new-func
  const f = new Function(...MATH, `"use strict"; return (${expr});`)
  return Number(f(...MATH_VALUES))
}

/** Convierte una opción ("$1,250", "3/4", "25%", "12 cm²", "-2.5") a número; null si no se puede. */
export function parseOption(o: string): number | null {
  let s = o
    .replace(/\*\*/g, '')
    .replace(/[²³]/g, '')
    .replace(/\$/g, '')
    .replace(/(\d),(\d{3})\b/g, '$1$2')
    .replace(/−/g, '-')
    .trim()
  s = s.replace(/^[a-zA-Z]\s*=\s*/, '') // "x = 4"
  s = s.replace(/\s*(%|[a-zA-ZáéíóúñÁÉÍÓÚ.]+\.?)(\s+[a-zA-ZáéíóúñÁÉÍÓÚ.]+)*$/, '') // unidades al final
  const frac = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(s)
  if (frac) return Number(frac[1]) / Number(frac[2])
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s)
  return null
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))

const errors: string[] = []
let checked = 0
for (const { questions } of loadBank()) {
  for (const q of questions) {
    if (!q.check) continue
    checked++
    let value: number
    try {
      value = evalCheck(q.check)
    } catch (e) {
      errors.push(`✗ ${q.id}: check no evalúa (${(e as Error).message})`)
      continue
    }
    if (!Number.isFinite(value)) {
      errors.push(`✗ ${q.id}: check da ${value}`)
      continue
    }
    const parsed = q.options.map(parseOption)
    const ans = parsed[q.answer]
    if (ans === null) {
      errors.push(`✗ ${q.id}: no se pudo leer la opción correcta "${q.options[q.answer]}" como número`)
      continue
    }
    if (!close(ans, value)) errors.push(`✗ ${q.id}: check = ${value} pero la opción marcada vale ${ans} ("${q.options[q.answer]}")`)
    parsed.forEach((p, i) => {
      if (i !== q.answer && p !== null && close(p, value)) errors.push(`✗ ${q.id}: la opción ${i} ("${q.options[i]}") también vale ${value}`)
    })
  }
}

if (errors.length) {
  console.error(errors.join('\n') + `\n\n${errors.length} error(es) en ${checked} preguntas con check.`)
  process.exit(1)
}
console.log(`✓ verify-math: ${checked} preguntas recalculadas, todas coinciden.`)
