import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Question, Section } from '../src/types.ts'

export const SECTION_IDS: Section[] = ['verbal', 'cuantitativo', 'integrado', 'redaccion', 'ingles']
const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data')

export function loadBank(): { file: string; section: Section; questions: Question[] }[] {
  return SECTION_IDS.map((section) => {
    const file = join(dataDir, `${section}.json`)
    const questions = JSON.parse(readFileSync(file, 'utf8')) as Question[]
    return { file: `src/data/${section}.json`, section, questions }
  })
}
