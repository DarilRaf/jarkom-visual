import { INF, linkCost, neighbors, sortedNodes, type Graph } from './graph'

/**
 * Distance Vector (Bellman-Ford) versi iterasi sinkron, sesuai format latihan:
 * t = 0 : tiap node cuma tahu biaya link langsung ke tetangga.
 * t = k : D_x(y) = min_v { c(x,v) + D_v(y) } pakai DV tetangga dari iterasi k-1.
 * Tie next-hop → tetangga dengan huruf duluan. Update cuma kalau strictly lebih kecil
 * dibanding kandidat lain di iterasi yang sama (dihitung ulang penuh tiap iterasi).
 */

export interface DvCell {
  d: number
  /** next hop; null buat diri sendiri / belum terjangkau */
  via: string | null
}

export type Vector = Record<string, DvCell>
export type Vectors = Record<string, Vector>

export interface DvFrame {
  t: number
  /** DV milik tiap node di akhir iterasi t */
  vectors: Vectors
  /** DV yang diterima tiap node dari tetangganya (hasil iterasi t-1, sudah kena poisoned reverse) */
  received: Record<string, Vectors>
  /** sel yang berubah dibanding iterasi sebelumnya: "x:y" */
  changed: string[]
  converged: boolean
  note: string
}

export interface DvOptions {
  poisonedReverse?: boolean
  maxIter?: number
  /** mulai dari vektor ini (mis. hasil konvergen sebelum link cost berubah) */
  start?: Vectors
  /** label buat frame awal kalau start diisi */
  startNote?: string
}

export function initialVectors(g: Graph): Vectors {
  const nodes = sortedNodes(g)
  const vs: Vectors = {}
  for (const x of nodes) {
    vs[x] = {}
    for (const y of nodes) {
      if (x === y) vs[x][y] = { d: 0, via: null }
      else {
        const c = linkCost(g, x, y)
        vs[x][y] = c === undefined ? { d: INF, via: null } : { d: c, via: y }
      }
    }
  }
  return vs
}

/** Vektor yang dikirim v ke x. Poisoned reverse: kalau v ke y lewat x, bilang ke x jaraknya ∞. */
function advertised(vs: Vectors, v: string, x: string, poisoned: boolean): Vector {
  const out: Vector = {}
  for (const [y, cell] of Object.entries(vs[v])) {
    out[y] = poisoned && cell.via === x && y !== x ? { d: INF, via: cell.via } : { ...cell }
  }
  return out
}

function step(g: Graph, prev: Vectors, poisoned: boolean) {
  const nodes = sortedNodes(g)
  const next: Vectors = {}
  const received: Record<string, Vectors> = {}
  for (const x of nodes) {
    const nbrs = neighbors(g, x)
    received[x] = {}
    for (const v of nbrs) received[x][v] = advertised(prev, v, x, poisoned)
    next[x] = {}
    for (const y of nodes) {
      if (y === x) {
        next[x][y] = { d: 0, via: null }
        continue
      }
      let best: DvCell = { d: INF, via: null }
      for (const v of nbrs) {
        const d = linkCost(g, x, v)! + received[x][v][y].d
        if (d < best.d) best = { d, via: v }
      }
      next[x][y] = best
    }
  }
  return { next, received }
}

function diff(a: Vectors, b: Vectors): string[] {
  const out: string[] = []
  for (const x of Object.keys(b))
    for (const y of Object.keys(b[x])) if (a[x][y].d !== b[x][y].d || a[x][y].via !== b[x][y].via) out.push(`${x}:${y}`)
  return out
}

export function distanceVector(g: Graph, opts: DvOptions = {}): DvFrame[] {
  const poisoned = opts.poisonedReverse ?? false
  const maxIter = opts.maxIter ?? 200
  let cur = opts.start ? structuredClone(opts.start) : initialVectors(g)
  const frames: DvFrame[] = [
    {
      t: 0,
      vectors: structuredClone(cur),
      received: {},
      changed: [],
      converged: false,
      note:
        opts.startNote ??
        't = 0: tiap node cuma tahu biaya link langsung ke tetangganya, sisanya ∞. Lalu DV ini dikirim ke tetangga.',
    },
  ]
  for (let t = 1; t <= maxIter; t++) {
    const { next, received } = step(g, cur, poisoned)
    const changed = diff(cur, next)
    const converged = changed.length === 0
    frames.push({
      t,
      vectors: next,
      received,
      changed,
      converged,
      note: converged
        ? `t = ${t}: ga ada DV yang berubah. Konvergen, ga ada lagi yang dikirim.`
        : `t = ${t}: tiap node hitung ulang pakai DV tetangga dari t = ${t - 1}. ${changed.length} sel berubah.`,
    })
    cur = next
    if (converged) break
  }
  return frames
}

/** Jalanin sampai konvergen, lalu ubah biaya satu link dan lanjut dari situ. */
export function dvAfterChange(
  g: Graph,
  change: { a: string; b: string; cost: number },
  opts: Omit<DvOptions, 'start' | 'startNote'> = {},
): DvFrame[] {
  const before = distanceVector(g, opts)
  const stable = before[before.length - 1].vectors
  const old = linkCost(g, change.a, change.b)
  const g2: Graph = {
    nodes: g.nodes,
    edges: g.edges.map((e) =>
      (e.a === change.a && e.b === change.b) || (e.a === change.b && e.b === change.a) ? { ...e, cost: change.cost } : e,
    ),
  }
  return distanceVector(g2, {
    ...opts,
    start: stable,
    startNote: `Kondisi konvergen sebelum perubahan. Lalu biaya ${change.a}–${change.b} berubah ${old} → ${change.cost}.`,
  })
}
