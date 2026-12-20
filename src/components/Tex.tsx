import katex from 'katex'
import { useMemo } from 'react'

/** Rumus KaTeX inline (atau display kalau block). */
export function Tex({ children, block }: { children: string; block?: boolean }) {
  const html = useMemo(() => katex.renderToString(children, { throwOnError: false, displayMode: block }), [children, block])
  return <span className={block ? 'block overflow-x-auto' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
}
