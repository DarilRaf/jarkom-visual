/**
 * Multi-switch self-learning (+ ARP opsional).
 * Tiap frame masuk ke switch: LEARN (MAC src, port masuk), lalu cari MAC dst:
 *  - ketemu, port sama dengan port masuk → FILTER (drop)
 *  - ketemu, port lain → FORWARD ke port itu aja
 *  - ga ketemu / broadcast → FLOOD ke semua port kecuali port masuk
 */

export const BCAST = 'FF'

export interface SwitchDef {
  id: string
  /** nomor port → nama perangkat di ujung kabel (host atau switch) */
  ports: Record<number, string>
}

export interface LanTopology {
  switches: SwitchDef[]
  /** host → IP (buat ARP) */
  hosts: Record<string, string>
}

export interface FrameSpec {
  src: string
  dst: string // nama host atau BCAST
  kind: 'data' | 'arp-req' | 'arp-rep'
  /** buat ARP: IP yang ditanya */
  arpIp?: string
}

export type SwitchAction = 'flood' | 'forward' | 'filter'

export interface SwitchEvent {
  type: 'switch'
  frame: number
  sw: string
  inPort: number
  learned: 'baru' | 'refresh' | 'pindah'
  action: SwitchAction
  outPorts: number[]
}

export interface HostEvent {
  type: 'host'
  frame: number
  host: string
  accepted: boolean
}

export type LanEvent = SwitchEvent | HostEvent

export interface LanStep {
  event: LanEvent
  /** switch table semua switch setelah event ini: sw → (MAC → port) */
  tables: Record<string, Record<string, number>>
  /** ARP table tiap host setelah event ini: host → (IP → MAC) */
  arp: Record<string, Record<string, string>>
  note: string
}

export interface LanRun {
  frames: FrameSpec[]
  steps: LanStep[]
}

const isSwitch = (t: LanTopology, id: string) => t.switches.some((s) => s.id === id)

/** Switch yang terhubung ke host, plus port-nya. */
function attach(t: LanTopology, host: string): { sw: string; port: number } {
  for (const s of t.switches) for (const [p, d] of Object.entries(s.ports)) if (d === host) return { sw: s.id, port: Number(p) }
  throw new Error(`host ${host} ga nyambung ke switch mana pun`)
}

function portTo(s: SwitchDef, neighbor: string): number {
  return Number(Object.entries(s.ports).find(([, d]) => d === neighbor)![0])
}

/**
 * Kirim beberapa frame berurutan. Kalau withArp, tiap kiriman data A→B didahului
 * ARP request (broadcast) + reply (unicast) kalau A belum tahu MAC B.
 */
export function runLan(t: LanTopology, sends: { src: string; dst: string }[], withArp: boolean): LanRun {
  const tables: Record<string, Record<string, number>> = Object.fromEntries(t.switches.map((s) => [s.id, {}]))
  const arp: Record<string, Record<string, string>> = Object.fromEntries(Object.keys(t.hosts).map((h) => [h, {}]))
  const frames: FrameSpec[] = []
  const steps: LanStep[] = []
  const snap = () => ({ tables: structuredClone(tables), arp: structuredClone(arp) })

  const plan: FrameSpec[] = []
  const arpKnown = Object.fromEntries(Object.keys(t.hosts).map((h) => [h, new Set<string>()]))
  for (const { src, dst } of sends) {
    if (withArp && !arpKnown[src].has(dst)) {
      plan.push({ src, dst: BCAST, kind: 'arp-req', arpIp: t.hosts[dst] })
      plan.push({ src: dst, dst: src, kind: 'arp-rep', arpIp: t.hosts[dst] })
      arpKnown[src].add(dst)
      arpKnown[dst].add(src)
    }
    plan.push({ src, dst, kind: 'data' })
  }

  plan.forEach((f, fi) => {
    frames.push(f)
    const label = f.kind === 'arp-req' ? `ARP request ${f.src} (siapa punya ${f.arpIp}?)` : f.kind === 'arp-rep' ? `ARP reply ${f.src} → ${f.dst}` : `frame ${f.src} → ${f.dst}`
    // antrean BFS: (switch, port masuk)
    const start = attach(t, f.src)
    const queue: { sw: string; inPort: number }[] = [{ sw: start.sw, inPort: start.port }]
    while (queue.length) {
      const { sw, inPort } = queue.shift()!
      const s = t.switches.find((x) => x.id === sw)!
      const tab = tables[sw]
      const learned: SwitchEvent['learned'] = tab[f.src] === undefined ? 'baru' : tab[f.src] === inPort ? 'refresh' : 'pindah'
      tab[f.src] = inPort
      let action: SwitchAction
      let outPorts: number[]
      const known = f.dst !== BCAST ? tab[f.dst] : undefined
      if (known === undefined) {
        action = 'flood'
        outPorts = Object.keys(s.ports).map(Number).filter((p) => p !== inPort)
      } else if (known === inPort) {
        action = 'filter'
        outPorts = []
      } else {
        action = 'forward'
        outPorts = [known]
      }
      const why =
        f.dst === BCAST
          ? 'MAC tujuan broadcast, jadi'
          : known === undefined
            ? `MAC ${f.dst} belum ada di tabel ${sw}, jadi`
            : known === inPort
              ? `MAC ${f.dst} ada di port ${known}, sama dengan port masuk, jadi`
              : `MAC ${f.dst} ada di port ${known}, jadi`
      steps.push({
        event: { type: 'switch', frame: fi, sw, inPort, learned, action, outPorts },
        ...snap(),
        note: `${label} masuk ${sw} lewat port ${inPort}. Learn: ${f.src} ↔ port ${inPort}${learned === 'refresh' ? ' (udah ada, TTL di-refresh)' : learned === 'pindah' ? ' (pindah port!)' : ''}. ${why} ${
          action === 'flood' ? `flood ke port ${outPorts.join(', ')}` : action === 'forward' ? `forward cuma ke port ${known}` : 'frame di-filter (dibuang)'
        }.`,
      })
      for (const p of outPorts) {
        const nb = s.ports[p]
        if (isSwitch(t, nb)) {
          queue.push({ sw: nb, inPort: portTo(t.switches.find((x) => x.id === nb)!, sw) })
        } else {
          const accepted = f.dst === BCAST || f.dst === nb
          if (accepted && f.kind === 'arp-req' && nb !== f.src) {
            // semua host terima broadcast, tapi cuma pemilik IP yang balas; dia sekalian catat MAC pengirim
            if (t.hosts[nb] === f.arpIp) arp[nb][t.hosts[f.src]] = f.src
          }
          if (accepted && f.kind === 'arp-rep' && nb === f.dst) arp[nb][t.hosts[f.src]] = f.src
          steps.push({
            event: { type: 'host', frame: fi, host: nb, accepted },
            ...snap(),
            note: !accepted
              ? `${nb} terima frame, tapi MAC tujuan ${f.dst} bukan dia, jadi NIC ${nb} buang.`
              : f.kind === 'arp-req'
                ? t.hosts[nb] === f.arpIp
                  ? `${nb} terima broadcast. IP ${f.arpIp} itu punya dia, jadi dia bakal balas (dan catat MAC ${f.src}).`
                  : `${nb} terima broadcast, tapi IP ${f.arpIp} bukan punya dia, jadi diabaikan.`
                : f.kind === 'arp-rep'
                  ? `${nb} terima ARP reply dan simpan ${t.hosts[f.src]} → MAC ${f.src} di ARP table.`
                  : `${nb} terima frame, MAC tujuan cocok, diteruskan ke layer atas.`,
          })
        }
      }
    }
  })
  return { frames, steps }
}

/** Topologi latihan: 3 switch akses + 1 switch inti. */
export const LAN3: LanTopology = {
  switches: [
    { id: 'S1', ports: { 1: 'A', 2: 'B', 3: 'C', 4: 'S4' } },
    { id: 'S2', ports: { 1: 'D', 2: 'E', 3: 'F', 4: 'S4' } },
    { id: 'S3', ports: { 1: 'G', 2: 'H', 3: 'I', 4: 'S4' } },
    { id: 'S4', ports: { 1: 'S1', 2: 'S2', 3: 'S3' } },
  ],
  hosts: Object.fromEntries('ABCDEFGHI'.split('').map((h, i) => [h, `10.0.0.${i + 1}`])),
}
