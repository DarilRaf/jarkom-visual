import { describe, expect, it } from 'vitest'
import { nodeEntries, nodes } from './nodes'
import { validateNodes } from './schema'

describe('konten node', () => {
  it('ada minimal satu node', () => {
    expect(nodes.length).toBeGreaterThan(0)
  })

  it('semua frontmatter konsisten (id, layer, prev/next/related)', () => {
    expect(validateNodes(nodeEntries)).toEqual([])
  })

  it('alur journey berurutan tanpa nomor dobel', () => {
    const steps = nodes.map((n) => n.meta.journey).filter((j): j is number => j !== undefined)
    expect(new Set(steps).size).toBe(steps.length)
  })
})
