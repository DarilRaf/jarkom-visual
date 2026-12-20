/**
 * BGP (disederhanakan jadi level AS) dengan policy customer/provider/peer.
 * Tiap ronde, tiap AS ngiklanin rute terbaiknya ke tetangga sesuai export policy.
 *
 * Export policy (kalau policy nyala):
 *  - rute dari customer (atau prefix sendiri) → boleh diiklanin ke SEMUA tetangga
 *  - rute dari peer/provider → cuma diiklanin ke customer
 *  (jadi provider ga mau jadi transit gratis antar peer, dan customer dual-homed ga jadi transit)
 * Import: tolak kalau AS sendiri udah ada di AS-PATH (cegah loop).
 * Seleksi: local pref (customer 100 > peer 90 > provider 80; kalau policy mati semua 100)
 *          → AS-PATH terpendek → tetangga dengan nama alfabet duluan.
 */

export type Rel = 'customer' | 'peer' | 'provider'

export interface AsLink {
  /** kalau type 'cp': a = provider, b = customer. kalau 'peer': setara */
  a: string
  b: string
  type: 'cp' | 'peer'
}

export interface AsTopology {
  ases: string[]
  links: AsLink[]
  pos: Record<string, [number, number]>
}

export interface BgpRoute {
  /** AS-PATH sebagaimana diterima (tetangga paling depan, origin paling belakang) */
  path: string[]
  from: string
  rel: Rel | 'self'
  localPref: number
}

export interface BgpMessage {
  from: string
  to: string
  path: string[]
  /** diterima atau ditolak saat import */
  accepted: boolean
  reason?: string
}

export interface BgpRound {
  round: number
  messages: BgpMessage[]
  /** export yang ditahan policy: from → to */
  blocked: { from: string; to: string; reason: string }[]
  /** semua rute yang diketahui tiap AS */
  ribIn: Record<string, BgpRoute[]>
  best: Record<string, BgpRoute | undefined>
  changed: string[]
  note: string
}

/** Hubungan tetangga n dilihat dari x: n itu customer/peer/provider-nya x. */
export function relation(t: AsTopology, x: string, n: string): Rel | undefined {
  for (const l of t.links) {
    if (l.type === 'peer' && ((l.a === x && l.b === n) || (l.a === n && l.b === x))) return 'peer'
    if (l.type === 'cp') {
      if (l.a === x && l.b === n) return 'customer'
      if (l.b === x && l.a === n) return 'provider'
    }
  }
  return undefined
}

export function asNeighbors(t: AsTopology, x: string): string[] {
  return t.ases.filter((n) => n !== x && relation(t, x, n) !== undefined).sort()
}

const PREF: Record<Rel | 'self', number> = { self: 1000, customer: 100, peer: 90, provider: 80 }

function better(a: BgpRoute, b: BgpRoute | undefined): boolean {
  if (!b) return true
  if (a.localPref !== b.localPref) return a.localPref > b.localPref
  if (a.path.length !== b.path.length) return a.path.length < b.path.length
  return a.from < b.from
}

function bestOf(routes: BgpRoute[]): BgpRoute | undefined {
  let best: BgpRoute | undefined
  for (const r of routes) if (better(r, best)) best = r
  return best
}

const key = (r?: BgpRoute) => (r ? `${r.from}:${r.path.join(' ')}` : '-')

export function runBgp(t: AsTopology, origin: string, opts: { policy: boolean; maxRounds?: number }): BgpRound[] {
  const ribIn: Record<string, BgpRoute[]> = Object.fromEntries(t.ases.map((a) => [a, []]))
  ribIn[origin] = [{ path: [], from: origin, rel: 'self', localPref: PREF.self }]
  const best: Record<string, BgpRoute | undefined> = Object.fromEntries(t.ases.map((a) => [a, bestOf(ribIn[a])]))
  const rounds: BgpRound[] = [
    {
      round: 0,
      messages: [],
      blocked: [],
      ribIn: structuredClone(ribIn),
      best: structuredClone(best),
      changed: [origin],
      note: `${origin} punya prefix-nya sendiri. AS lain belum tahu apa-apa.`,
    },
  ]
  const advertised = new Map<string, string>() // "x>n" → key rute terakhir yang diiklanin
  for (let round = 1; round <= (opts.maxRounds ?? 12); round++) {
    const messages: BgpMessage[] = []
    const blocked: BgpRound['blocked'] = []
    const snapshot = structuredClone(best)
    for (const x of t.ases) {
      const r = snapshot[x]
      if (!r) continue
      for (const n of asNeighbors(t, x)) {
        if (n === r.from && r.rel !== 'self') continue // ga ngiklanin balik ke yang ngasih
        const relN = relation(t, x, n)!
        if (opts.policy && r.rel !== 'self' && r.rel !== 'customer' && relN !== 'customer') {
          blocked.push({
            from: x,
            to: n,
            reason: `rute ${x} ke prefix ini dari ${r.rel} (${r.from}), dan ${n} itu ${relN}-nya, jadi ga diiklanin`,
          })
          continue
        }
        const path = [x, ...r.path]
        const k = `${x}>${n}`
        if (advertised.get(k) === path.join(' ')) continue // udah pernah, ga berubah
        advertised.set(k, path.join(' '))
        const loop = path.includes(n)
        messages.push({ from: x, to: n, path, accepted: !loop, reason: loop ? `${n} ada di AS-PATH, tolak (loop)` : undefined })
      }
    }
    // terapin pesan
    for (const m of messages) {
      if (!m.accepted) continue
      const rel = relation(t, m.to, m.from)!
      const route: BgpRoute = { path: m.path, from: m.from, rel, localPref: opts.policy ? PREF[rel] : 100 }
      ribIn[m.to] = [...ribIn[m.to].filter((x) => x.from !== m.from), route]
    }
    const changed: string[] = []
    for (const a of t.ases) {
      const b = bestOf(ribIn[a])
      if (key(b) !== key(best[a])) changed.push(a)
      best[a] = b
    }
    const done = messages.length === 0
    rounds.push({
      round,
      messages,
      blocked,
      ribIn: structuredClone(ribIn),
      best: structuredClone(best),
      changed,
      note: done
        ? `Ronde ${round}: ga ada iklan baru. BGP udah stabil.`
        : `Ronde ${round}: ${messages.length} UPDATE dikirim${blocked.length ? `, ${blocked.length} ditahan policy` : ''}. ${
            changed.length ? `Rute terbaik berubah di ${changed.join(', ')}.` : 'Rute terbaik ga ada yang berubah.'
          }`,
    })
    if (done) break
  }
  return rounds
}

/**
 * Topologi contoh: A, B, C provider yang saling peering.
 * W customer A, X customer B dan C (dual-homed), Y customer C.
 */
export const BGP_TOPO: AsTopology = {
  ases: ['A', 'B', 'C', 'W', 'X', 'Y'],
  links: [
    { a: 'A', b: 'B', type: 'peer' },
    { a: 'B', b: 'C', type: 'peer' },
    { a: 'A', b: 'C', type: 'peer' },
    { a: 'A', b: 'W', type: 'cp' },
    { a: 'B', b: 'X', type: 'cp' },
    { a: 'C', b: 'X', type: 'cp' },
    { a: 'C', b: 'Y', type: 'cp' },
  ],
  pos: { A: [20, 14], B: [50, 34], C: [80, 14], W: [8, 52], X: [65, 56], Y: [94, 48] },
}
