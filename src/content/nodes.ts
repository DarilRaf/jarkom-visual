import type { ConceptNode, NodeMeta } from './schema'
import { validateNodes } from './schema'

type MdxModule = { default: ConceptNode['Content']; frontmatter: NodeMeta }

const modules = import.meta.glob<MdxModule>('./nodes/*.mdx', { eager: true })

const entries = Object.entries(modules).map(([file, mod]) => ({ file, meta: mod.frontmatter, mod }))

if (import.meta.env.DEV) {
  const errors = validateNodes(entries)
  if (errors.length) console.error('[konten] node bermasalah:\n' + errors.join('\n'))
}

export const nodes: ConceptNode[] = entries
  .filter((e) => e.meta)
  .map((e) => ({ meta: e.meta, Content: e.mod.default }))
  .sort((a, b) => a.meta.order - b.meta.order)

export const nodeById = new Map(nodes.map((n) => [n.meta.id, n]))
export const nodeEntries = entries
