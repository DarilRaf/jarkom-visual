/** Graf berbobot tak berarah buat simulator routing. */
export interface Edge {
  a: string
  b: string
  cost: number
}

export interface Graph {
  nodes: string[]
  edges: Edge[]
}

export const INF = Number.POSITIVE_INFINITY

/** Biaya link langsung a-b, atau undefined kalau bukan tetangga. */
export function linkCost(g: Graph, a: string, b: string): number | undefined {
  const e = g.edges.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))
  return e?.cost
}

/** Tetangga sebuah node, urut alfabet (dipakai buat aturan tie-break). */
export function neighbors(g: Graph, x: string): string[] {
  const out = new Set<string>()
  for (const e of g.edges) {
    if (e.a === x) out.add(e.b)
    if (e.b === x) out.add(e.a)
  }
  return [...out].sort()
}

export function sortedNodes(g: Graph): string[] {
  return [...g.nodes].sort()
}

/** Format angka jarak: ∞ buat tak hingga. */
export function fmt(d: number): string {
  return d === INF ? '∞' : String(d)
}

/** Ganti biaya satu link (mengembalikan graf baru). */
export function withCost(g: Graph, a: string, b: string, cost: number): Graph {
  return {
    nodes: g.nodes,
    edges: g.edges.map((e) => ((e.a === a && e.b === b) || (e.a === b && e.b === a) ? { ...e, cost } : e)),
  }
}
