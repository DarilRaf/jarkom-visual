/**
 * Hop-by-hop: paket IP jalan dari host ke host lewat switch dan router.
 * Tiap link L2: MAC src/dst diganti. IP src/dst tetap end-to-end, kecuali lewat NAT.
 * Router: TTL−1, lookup longest prefix match, ARP ke next hop, bungkus frame baru.
 */

export interface Nic {
  /** id unik, mis. "H1" atau "R1.g0" */
  id: string
  device: string
  ip: string
  mac: string
  prefix: number
  subnet: string
}

export interface Route {
  /** "a.b.c.d/x" */
  dest: string
  /** IP next hop, atau null = terhubung langsung */
  via: string | null
  iface: string
  /** catatan, mis. rute statis yang cuma ada kalau NAT mati */
  onlyWithoutNat?: boolean
}

export interface Router {
  id: string
  ifaces: string[]
  routes: Route[]
  /** NAT: inside → outside */
  nat?: { inside: string; outside: string }
}

export interface Host {
  id: string
  nic: string
  gateway: string
}

export interface Subnet {
  id: string
  cidr: string
  /** nama switch (kosong = link point-to-point) */
  switch?: string
}

export interface Topology {
  hosts: Host[]
  routers: Router[]
  nics: Nic[]
  subnets: Subnet[]
}

export interface Packet {
  srcIp: string
  dstIp: string
  srcPort: number
  dstPort: number
  ttl: number
}

export type HopKind = 'arp-req' | 'arp-rep' | 'data' | 'drop' | 'deliver'

export interface HopFrame {
  kind: HopKind
  subnet?: string
  /** NIC pengirim & penerima di link ini */
  from: string
  to: string[]
  srcMac?: string
  dstMac?: string
  packet?: Packet
  /** ARP: IP yang ditanya */
  arpTarget?: string
  /** NAT yang terjadi di router sebelum frame ini dikirim */
  nat?: { before: string; after: string }
  note: string
  /** arah: request atau balasan */
  leg: 'request' | 'reply'
}

export interface NatEntry {
  wan: string
  lan: string
}

export interface HopResult {
  frames: HopFrame[]
  natTable: NatEntry[]
  delivered: boolean
}

export const BROADCAST = 'FF:FF:FF:FF:FF:FF'

// ---------- util IP ----------
export function ipToInt(ip: string): number {
  return ip.split('.').reduce((acc, o) => (acc << 8) + Number(o), 0) >>> 0
}
export function inPrefix(ip: string, cidr: string): boolean {
  const [net, len] = cidr.split('/')
  const n = Number(len)
  if (n === 0) return true
  const mask = (~0 << (32 - n)) >>> 0
  return ((ipToInt(ip) & mask) >>> 0) === ((ipToInt(net) & mask) >>> 0)
}

/** Longest prefix match. */
export function lookup(routes: Route[], ip: string, natOn: boolean): Route | undefined {
  return routes
    .filter((r) => !(r.onlyWithoutNat && natOn))
    .filter((r) => inPrefix(ip, r.dest))
    .sort((a, b) => Number(b.dest.split('/')[1]) - Number(a.dest.split('/')[1]))[0]
}

// ---------- simulasi ----------
export interface HopOptions {
  natOn: boolean
  /** true = ARP cache kosong di awal, jadi tiap hop baru perlu ARP request/reply */
  arpEmpty: boolean
  withReply: boolean
}

export function simulate(topo: Topology, srcHost: string, dstHost: string, opts: HopOptions): HopResult {
  const nic = (id: string) => topo.nics.find((n) => n.id === id)!
  const nicByIp = (ip: string) => topo.nics.find((n) => n.ip === ip)
  const host = (id: string) => topo.hosts.find((h) => h.id === id)!
  const router = (id: string) => topo.routers.find((r) => r.id === id)
  const arp: Record<string, Set<string>> = {} // device -> IP yang MAC-nya udah diketahui
  const known = (dev: string, ip: string) => !opts.arpEmpty || (arp[dev]?.has(ip) ?? false)
  const learn = (dev: string, ip: string) => (arp[dev] ??= new Set()).add(ip)
  const natTable: NatEntry[] = []
  const frames: HopFrame[] = []
  let natPort = 40001

  const sendOnLink = (fromNic: Nic, nextHopIp: string, packet: Packet, leg: HopFrame['leg'], nat?: HopFrame['nat']) => {
    const target = nicByIp(nextHopIp)
    const subnet = topo.subnets.find((s) => s.id === fromNic.subnet)!
    if (!target || target.subnet !== fromNic.subnet) return undefined
    if (!known(fromNic.device, nextHopIp)) {
      const others = topo.nics.filter((n) => n.subnet === fromNic.subnet && n.id !== fromNic.id).map((n) => n.id)
      frames.push({
        kind: 'arp-req',
        subnet: subnet.id,
        from: fromNic.id,
        to: others,
        srcMac: fromNic.mac,
        dstMac: BROADCAST,
        arpTarget: nextHopIp,
        note: `${fromNic.device} belum tahu MAC ${nextHopIp}. ARP request di-broadcast${subnet.switch ? ` lewat ${subnet.switch}` : ''}: "siapa punya ${nextHopIp}?"`,
        leg,
      })
      frames.push({
        kind: 'arp-rep',
        subnet: subnet.id,
        from: target.id,
        to: [fromNic.id],
        srcMac: target.mac,
        dstMac: fromNic.mac,
        arpTarget: nextHopIp,
        note: `${target.device} jawab unicast: "${nextHopIp} itu aku, MAC-ku ${target.mac}". ${fromNic.device} simpan di ARP cache.`,
        leg,
      })
      learn(fromNic.device, nextHopIp)
      learn(target.device, fromNic.ip)
    }
    frames.push({
      kind: 'data',
      subnet: subnet.id,
      from: fromNic.id,
      to: [target.id],
      srcMac: fromNic.mac,
      dstMac: target.mac,
      packet: { ...packet },
      nat,
      note: '',
      leg,
    })
    return target
  }

  /** Kirim satu arah. Mengembalikan paket yang diterima host tujuan, atau undefined kalau di-drop. */
  const run = (from: string, packet: Packet, leg: HopFrame['leg'], destHostId: string): Packet | undefined => {
    const h = host(from)
    const myNic = nic(h.nic)
    const subnet = topo.subnets.find((s) => s.id === myNic.subnet)!
    const direct = inPrefix(packet.dstIp, subnet.cidr)
    const firstHop = direct ? packet.dstIp : h.gateway
    let target = sendOnLink(myNic, firstHop, packet, leg)
    if (!target) {
      frames.push({ kind: 'drop', from: myNic.id, to: [], note: `${from} ga nemu ${firstHop} di subnetnya. Paket ga bisa dikirim.`, leg })
      return undefined
    }
    frames[frames.length - 1].note = direct
      ? `${packet.dstIp} satu subnet dengan ${from} (${subnet.cidr}), jadi dikirim LANGSUNG: MAC tujuan = MAC host tujuan, ga lewat router.`
      : `${packet.dstIp} beda subnet, jadi ${from} kirim ke gateway ${h.gateway}. IP tujuan tetap ${packet.dstIp}, tapi MAC tujuan = MAC router.`

    for (let hops = 0; hops < 16; hops++) {
      const dev = target.device
      const r = router(dev)
      if (!r) {
        // sampai di host
        if (dev === destHostId || target.ip === packet.dstIp) {
          frames.push({
            kind: 'deliver',
            from: target.id,
            to: [],
            packet: { ...packet },
            note: `${dev} terima paket (IP tujuan ${packet.dstIp} cocok), lepas header, kasih ke port ${packet.dstPort}.`,
            leg,
          })
          return packet
        }
        frames.push({ kind: 'drop', from: target.id, to: [], note: `${dev} bukan tujuan, paket dibuang.`, leg })
        return undefined
      }
      // router
      const inIface = target.id
      let nat: HopFrame['nat'] | undefined
      // NAT arah masuk: paket ke IP publik router
      if (opts.natOn && r.nat && inIface === r.nat.outside && packet.dstIp === nic(r.nat.outside).ip) {
        const entry = natTable.find((e) => e.wan === `${packet.dstIp}:${packet.dstPort}`)
        if (!entry) {
          frames.push({
            kind: 'drop',
            from: inIface,
            to: [],
            note: `${dev} ga punya entri NAT buat ${packet.dstIp}:${packet.dstPort}. Koneksi dari luar yang ga diminta dari dalam dibuang.`,
            leg,
          })
          return undefined
        }
        const [ip, port] = entry.lan.split(':')
        nat = { before: `dst ${packet.dstIp}:${packet.dstPort}`, after: `dst ${ip}:${port}` }
        packet = { ...packet, dstIp: ip, dstPort: Number(port) }
      }
      if (packet.dstIp === nic(inIface).ip) {
        frames.push({ kind: 'deliver', from: inIface, to: [], packet: { ...packet }, note: `Paket ditujukan ke ${dev} sendiri.`, leg })
        return packet
      }
      const route = lookup(r.routes, packet.dstIp, opts.natOn)
      if (!route) {
        frames.push({
          kind: 'drop',
          from: inIface,
          to: [],
          note: `${dev} ga punya rute ke ${packet.dstIp}${opts.natOn ? ' (alamat privat ga dirutekan di Internet)' : ''}. Paket dibuang, ICMP destination unreachable dikirim balik.`,
          leg,
        })
        return undefined
      }
      if (packet.ttl <= 1) {
        frames.push({ kind: 'drop', from: inIface, to: [], note: `TTL habis di ${dev}. Paket dibuang, ICMP time exceeded.`, leg })
        return undefined
      }
      packet = { ...packet, ttl: packet.ttl - 1 }
      const outNic = nic(route.iface)
      // NAT arah keluar: inside → outside
      if (opts.natOn && r.nat && inIface === r.nat.inside && route.iface === r.nat.outside) {
        const lan = `${packet.srcIp}:${packet.srcPort}`
        let entry = natTable.find((e) => e.lan === lan)
        if (!entry) {
          entry = { wan: `${outNic.ip}:${natPort++}`, lan }
          natTable.push(entry)
        }
        const [ip, port] = entry.wan.split(':')
        nat = { before: `src ${lan}`, after: `src ${ip}:${port}` }
        packet = { ...packet, srcIp: ip, srcPort: Number(port) }
      }
      const nextHop = route.via ?? packet.dstIp
      const t = sendOnLink(outNic, nextHop, packet, leg, nat)
      if (!t) {
        frames.push({ kind: 'drop', from: inIface, to: [], note: `${dev} ga bisa nyampe next hop ${nextHop}.`, leg })
        return undefined
      }
      const dataFrame = frames[frames.length - 1]
      dataFrame.note =
        `${dev} buang header frame lama, lookup ${packet.dstIp} → ${route.dest}${route.via ? ` via ${route.via}` : ' (terhubung langsung)'}` +
        `, TTL jadi ${packet.ttl}${nat ? `, NAT ganti ${nat.before} → ${nat.after}` : ''}, lalu bungkus frame baru: MAC src = ${outNic.id}, MAC dst = ${t.device}.`
      target = t
    }
    return undefined
  }

  const src = nic(host(srcHost).nic)
  const dst = nic(host(dstHost).nic)
  const req: Packet = { srcIp: src.ip, dstIp: dst.ip, srcPort: 50000, dstPort: 80, ttl: 64 }
  const got = run(srcHost, req, 'request', dstHost)
  let delivered = got !== undefined
  if (got && opts.withReply) {
    const reply: Packet = { srcIp: got.dstIp, dstIp: got.srcIp, srcPort: got.dstPort, dstPort: got.srcPort, ttl: 64 }
    delivered = run(dstHost, reply, 'reply', srcHost) !== undefined
  }
  return { frames, natTable, delivered }
}
