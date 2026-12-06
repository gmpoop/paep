/**
 * npm run validate — revisa el banco de preguntas completo.
 * Falla (exit 1) si hay errores de esquema; imprime un reporte de cobertura.
 */
import { loadBank, SECTION_IDS } from './bank.ts'

const errors: string[] = []
const warnings: string[] = []
const ids = new Map<string, string>()
const err = (id: string, msg: string) => errors.push(`✗ ${id}: ${msg}`)

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

const bank = loadBank()
for (const { file, section, questions } of bank) {
  if (!Array.isArray(questions)) {
    errors.push(`✗ ${file}: no es un arreglo`)
    continue
  }
  questions.forEach((q, n) => {
    const id = isStr(q?.id) ? q.id : `${file}[${n}]`
    if (!isStr(q?.id)) err(id, 'id vacío')
    else if (ids.has(q.id)) err(id, `id duplicado (también en ${ids.get(q.id)})`)
    else ids.set(q.id, file)
    if (q.section !== section) err(id, `section "${q.section}" no coincide con el archivo ${file}`)
    if (!isStr(q.topic)) err(id, 'topic vacío')
    if (![1, 2, 3].includes(q.difficulty)) err(id, `difficulty inválida: ${q.difficulty}`)
    if (!isStr(q.prompt)) err(id, 'prompt vacío')
    if (q.passage !== undefined && !isStr(q.passage)) err(id, 'passage vacío')
    if (!Array.isArray(q.options) || q.options.length < 4 || q.options.length > 5) err(id, 'debe tener 4 o 5 opciones')
    else {
      if (q.options.some((o) => !isStr(o))) err(id, 'opción vacía')
      const norm = q.options.map((o) => String(o).trim().toLowerCase())
      if (new Set(norm).size !== norm.length) err(id, 'opciones duplicadas')
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) err(id, `answer fuera de rango: ${q.answer}`)
    }
    if (!isStr(q.explanation)) err(id, 'explicación vacía')
    if (q.tip !== undefined && !isStr(q.tip)) err(id, 'tip vacío')
    if (!isStr(q.source)) err(id, 'source vacío')
    else if (!/^(material-oficial: .+|generada)$/.test(q.source)) err(id, `source con formato inválido: "${q.source}"`)
    if (typeof q.verified !== 'boolean') err(id, 'verified debe ser boolean')
    if (q.check !== undefined && !isStr(q.check)) err(id, 'check vacío')
    if (section === 'cuantitativo' && q.verified && !q.check) warnings.push(`⚠ ${id}: cuantitativa verificada sin "check"`)
  })
}

// ---- Reporte ----
const all = bank.flatMap((b) => b.questions)
console.log(`\nBanco: ${all.length} preguntas (${all.filter((q) => q.verified).length} verificadas)\n`)
for (const s of SECTION_IDS) {
  const qs = all.filter((q) => q.section === s)
  const d = [1, 2, 3].map((k) => qs.filter((q) => q.difficulty === k).length)
  const pct = d.map((x) => (qs.length ? Math.round((x / qs.length) * 100) : 0))
  console.log(`■ ${s.padEnd(13)} ${String(qs.length).padStart(3)} preg. · dificultad 1/2/3: ${d.join('/')} (${pct.join('%/')}%)`)
  const topics = new Map<string, number>()
  for (const q of qs) topics.set(q.topic, (topics.get(q.topic) ?? 0) + 1)
  console.log('   ' + [...topics].map(([t, n]) => `${t} ${n}`).join(' · '))
  if (qs.length < 20) warnings.push(`⚠ ${s}: solo ${qs.length} preguntas (meta mínima 20)`)
}

if (warnings.length) console.log('\n' + warnings.join('\n'))
if (errors.length) {
  console.error(`\n${errors.join('\n')}\n\n${errors.length} error(es).`)
  process.exit(1)
}
console.log('\n✓ Esquema válido.')
