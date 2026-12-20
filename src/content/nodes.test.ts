import { describe, expect, it } from 'vitest'
import { nodeEntries, nodes } from './nodes'
import { validateNodes } from './schema'
import { simById } from '../sims/registry'

describe('konten node', () => {
  it('sim di tiap node terdaftar di Lab', () => {
    const bad = nodes.filter((n) => n.meta.sim && !simById.has(n.meta.sim)).map((n) => `${n.meta.id}: ${n.meta.sim}`)
    expect(bad).toEqual([])
  })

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

import { DEVICES, LINKS, SCENES } from './journey'

describe('scene journey', () => {
  const deviceIds = new Set(DEVICES.map((d) => d.id))

  it('tiap node journey punya scene, dan sebaliknya', () => {
    const journeyIds = nodes.filter((n) => n.meta.journey !== undefined).map((n) => n.meta.id).sort()
    expect(Object.keys(SCENES).sort()).toEqual(journeyIds)
  })

  it('jalur paket cuma lewat perangkat yang ada', () => {
    for (const [id, scene] of Object.entries(SCENES)) {
      for (const path of scene.paths) {
        expect(path.length, id).toBeGreaterThanOrEqual(2)
        for (const d of path) expect(deviceIds.has(d), `${id}: ${d}`).toBe(true)
      }
    }
  })
})

describe('kabel journey', () => {
  it('paket cuma lompat antar perangkat yang terhubung kabel', () => {
    const linked = new Set(LINKS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]))
    for (const [id, scene] of Object.entries(SCENES)) {
      for (const path of scene.paths) {
        for (let i = 1; i < path.length; i++) {
          expect(linked.has(`${path[i - 1]}|${path[i]}`), `${id}: ${path[i - 1]} → ${path[i]}`).toBe(true)
        }
      }
    }
  })
})

describe('struktur heading MDX', () => {
  it('"Jebakan Ujian" jadi heading terakhir di tiap node (dipakai halaman Ujian)', async () => {
    // baca file mentah (plugin MDX ikut nge-compile ?raw, jadi pakai fs; tes jalan di node)
    const fsName = 'node:fs'
    const fs = (await import(/* @vite-ignore */ fsName)) as {
      readdirSync(p: URL): string[]
      readFileSync(p: URL, enc: 'utf-8'): string
    }
    const dir = new URL('./nodes/', import.meta.url)
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mdx'))
    expect(files.length).toBe(nodes.length)
    for (const f of files) {
      const heads = fs.readFileSync(new URL(f, dir), 'utf-8').split(/\r?\n/).filter((l) => l.startsWith('## '))
      expect(heads.at(-1), f).toBe('## Jebakan Ujian')
    }
  })
})
