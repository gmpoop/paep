import guia from '../data/guia-oficial.md?raw'
import { Md } from '../lib/markdown'
import { navigate } from '../lib/router'
import { useHotkeys } from '../lib/useHotkeys'

/** Los enlaces externos se abren en otra pestaña para no salir de la app instalada. */
const text = guia

export function Guia() {
  useHotkeys((e) => {
    if (e.key === 'Escape') navigate('')
  })
  return (
    <div
      onClickCapture={(e) => {
        const a = (e.target as HTMLElement).closest('a')
        if (a && /^https?:/.test(a.getAttribute('href') ?? '')) {
          e.preventDefault()
          window.open(a.href, '_blank', 'noopener')
        }
      }}
    >
      <Md text={text} className="guia pb-16 leading-relaxed" />
    </div>
  )
}
