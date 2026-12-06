import { marked } from 'marked'
import { memo } from 'react'

marked.setOptions({ gfm: true, breaks: true })

/** Renderiza Markdown local (contenido propio del banco, no de usuarios). */
export const Md = memo(function Md({ text, className = '', inline = false }: { text: string; className?: string; inline?: boolean }) {
  const html = inline ? (marked.parseInline(text) as string) : (marked.parse(text) as string)
  return inline ? (
    <span className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
  )
})
