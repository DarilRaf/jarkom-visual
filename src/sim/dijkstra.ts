import { INF, linkCost, neighbors, sortedNodes, type Graph } from './graph'

/**
 * Dijkstra (link state) langkah demi langkah, pakai aturan latihan SCeLE:
 * - D(v) cuma diganti kalau hasil baru STRICTLY lebih kecil (sama → p(v) tetap)
 * - kalau ada beberapa kandidat D minimum, pilih yang hurufnya duluan (alfabet)
 */

export interface Cell {
  d: number
  p: string | null
}

export interface Relax {
  v: string
  /** D(w) + c(w,v) */
  candidate: number
  old: number
  updated: boolean
}

export interface DijkstraFrame {
  step: number
  /** urutan node masuk N' */
  nPrime: string[]
  table: Record<string, Cell>
  /** node yang baru dimasukin ke N' di langkah ini */
  picked?: string
  /** node lain yang D-nya sama dengan picked (kalah tie-break) */
  tiedWith: string[]
  relax: Relax[]
  note: string
}

export interface DijkstraResult {
  frames: DijkstraFrame[]
  /** tujuan → link keluar pertama dari source */
  forwarding: Record<string, string>
  /** tujuan → jalur lengkap dari source */
  paths: Record<string, string[]>
}

export function dijkstra(g: Graph, source: string): DijkstraResult {
  const nodes = sortedNodes(g)
  const table: Record<string, Cell> = {}
  for (const v of nodes) {
    if (v === source) continue
    const c = linkCost(g, source, v)
    table[v] = c === undefined ? { d: INF, p: null } : { d: c, p: source }
  }
  const nPrime = [source]
  const frames: DijkstraFrame[] = [
    {
      step: 0,
      nPrime: [...nPrime],
      table: structuredClone(table),
      tiedWith: [],
      relax: [],
      note: `Inisialisasi: N' = {${source}}. Tetangga ${source} dapet biaya link langsung, sisanya ∞.`,
    },
  ]

  while (nPrime.length < nodes.length) {
    const rest = nodes.filter((v) => !nPrime.includes(v))
    const min = Math.min(...rest.map((v) => table[v].d))
    if (min === INF) {
      frames.push({
        step: frames.length,
        nPrime: [...nPrime],
        table: structuredClone(table),
        tiedWith: [],
        relax: [],
        note: `Sisa node (${rest.join(', ')}) ga terjangkau dari ${source}. Selesai.`,
      })
      break
    }
    const tied = rest.filter((v) => table[v].d === min) // sudah urut alfabet
    const w = tied[0]
    nPrime.push(w)
    const relax: Relax[] = []
    for (const v of neighbors(g, w)) {
      if (nPrime.includes(v)) continue
      const candidate = table[w].d + linkCost(g, w, v)!
      const old = table[v].d
      const updated = candidate < old
      if (updated) table[v] = { d: candidate, p: w }
      relax.push({ v, candidate, old, updated })
    }
    const upd = relax.filter((r) => r.updated).map((r) => `${r.v} → ${r.candidate} lewat ${w}`)
    const tieNote = tied.length > 1 ? ` Seri dengan ${tied.slice(1).join(', ')} (D = ${min}), pilih alfabet duluan.` : ''
    frames.push({
      step: frames.length,
      nPrime: [...nPrime],
      table: structuredClone(table),
      picked: w,
      tiedWith: tied.slice(1),
      relax,
      note:
        `Pilih ${w} (D = ${min}) masuk N'.${tieNote} ` +
        (relax.length === 0
          ? 'Ga ada tetangga di luar N\' yang perlu dicek.'
          : upd.length > 0
            ? `Update: ${upd.join('; ')}.`
            : 'Ga ada D yang lebih kecil, tabel tetap.'),
    })
  }

  const forwarding: Record<string, string> = {}
  const paths: Record<string, string[]> = {}
  for (const v of nodes) {
    if (v === source || table[v].d === INF) continue
    const path = [v]
    let cur = v
    while (table[cur] && table[cur].p !== source) {
      cur = table[cur].p!
      path.unshift(cur)
    }
    path.unshift(source)
    paths[v] = path
    forwarding[v] = `(${source},${path[1]})`
  }
  return { frames, forwarding, paths }
}
