import cheatsheet from '../data/cheatsheet.md?raw'
import { Md } from '../lib/markdown'
import { navigate } from '../lib/router'
import { useHotkeys } from '../lib/useHotkeys'

export function Formulario() {
  useHotkeys((e) => {
    if (e.key === 'Escape') navigate('')
  })
  return <Md text={cheatsheet} className="pb-16 leading-relaxed" />
}
