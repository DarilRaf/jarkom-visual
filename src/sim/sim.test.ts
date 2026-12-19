import { describe, expect, it } from 'vitest'
import { dijkstra } from './dijkstra'
import { distanceVector, dvAfterChange } from './dv'
import { INF } from './graph'
import { simulate } from './hop'
import { GRAPH_PRESETS, HOP_TOPOLOGY } from './presets'

const preset = (id: string) => GRAPH_PRESETS.find((p) => p.id === id)!.graph

describe('Dijkstra', () => {
  const r = dijkstra(preset('enam'), 'u')
  const last = r.frames[r.frames.length - 1]

  it('jarak akhir dari u benar', () => {
    const d = Object.fromEntries(Object.entries(last.table).map(([k, c]) => [k, c.d]))
    expect(d).toEqual({ v: 2, w: 3, x: 1, y: 2, z: 4 })
  })

  it('urutan N\' pakai tie-break alfabet (v sebelum y)', () => {
    expect(last.nPrime).toEqual(['u', 'x', 'v', 'y', 'w', 'z'])
    const stepV = r.frames.find((f) => f.picked === 'v')!
    expect(stepV.tiedWith).toEqual(['y'])
  })

  it('cuma update kalau strictly lebih kecil (w lewat v = 5 ga ganti w = 4 lewat x)', () => {
    const stepV = r.frames.find((f) => f.picked === 'v')!
    const w = stepV.relax.find((x) => x.v === 'w')!
    expect(w).toMatchObject({ candidate: 5, old: 4, updated: false })
    expect(stepV.table.w).toEqual({ d: 4, p: 'x' })
  })

  it('forwarding table: v langsung, sisanya lewat x', () => {
    expect(r.forwarding).toEqual({ v: '(u,v)', w: '(u,x)', x: '(u,x)', y: '(u,x)', z: '(u,x)' })
    expect(r.paths.z).toEqual(['u', 'x', 'y', 'z'])
  })

  it('node yang ga terjangkau berhenti dengan rapi', () => {
    const g = { nodes: ['a', 'b', 'c'], edges: [{ a: 'a', b: 'b', cost: 1 }] }
    const res = dijkstra(g, 'a')
    expect(res.frames[res.frames.length - 1].table.c.d).toBe(INF)
    expect(res.forwarding.c).toBeUndefined()
  })
})

describe('Distance Vector', () => {
  it('segitiga: t=0 cuma link langsung, t=1 x ke z lewat y = 3', () => {
    const f = distanceVector(preset('segitiga'))
    expect(f[0].vectors.x.z).toEqual({ d: 7, via: 'z' })
    expect(f[1].vectors.x.z).toEqual({ d: 3, via: 'y' })
    expect(f[f.length - 1].converged).toBe(true)
  })

  it('hasil konvergen sama dengan Dijkstra di tiap node', () => {
    const g = preset('tujuh')
    const f = distanceVector(g)
    const final = f[f.length - 1].vectors
    for (const s of g.nodes) {
      const dj = dijkstra(g, s).frames.at(-1)!.table
      for (const [dst, cell] of Object.entries(dj)) expect(final[s][dst].d).toBe(cell.d)
    }
  })

  it('count-to-infinity: x–y 4 → 60, akhirnya y = 51 lewat z, z = 50 langsung, butuh banyak iterasi', () => {
    const f = dvAfterChange(preset('count-to-infinity'), { a: 'x', b: 'y', cost: 60 })
    const final = f[f.length - 1]
    expect(final.converged).toBe(true)
    expect(final.vectors.y.x).toEqual({ d: 51, via: 'z' })
    expect(final.vectors.z.x).toEqual({ d: 50, via: 'x' })
    expect(f.length).toBeGreaterThan(30)
  })

  it('poisoned reverse bikin kasus yang sama konvergen jauh lebih cepat', () => {
    const slow = dvAfterChange(preset('count-to-infinity'), { a: 'x', b: 'y', cost: 60 })
    const fast = dvAfterChange(preset('count-to-infinity'), { a: 'x', b: 'y', cost: 60 }, { poisonedReverse: true })
    expect(fast[fast.length - 1].vectors.y.x.d).toBe(51)
    expect(fast.length).toBeLessThan(6)
    expect(fast.length).toBeLessThan(slow.length)
  })

  it('good news travels fast: biaya turun konvergen dalam beberapa iterasi', () => {
    const f = dvAfterChange(preset('count-to-infinity'), { a: 'x', b: 'y', cost: 1 })
    expect(f.length).toBeLessThanOrEqual(4)
    expect(f.at(-1)!.vectors.z.x).toEqual({ d: 2, via: 'y' })
  })
})

describe('Hop-by-hop', () => {
  const opts = { natOn: true, arpEmpty: false, withReply: false }

  it('H1 → SRV lewat NAT: MAC ganti tiap link, IP src ganti di R1, TTL turun', () => {
    const r = simulate(HOP_TOPOLOGY, 'H1', 'SRV', opts)
    const data = r.frames.filter((f) => f.kind === 'data')
    expect(data.map((f) => [f.srcMac, f.dstMac])).toEqual([
      ['AA:AA:AA:00:00:10', '11:11:11:00:00:01'],
      ['11:11:11:00:00:02', '22:22:22:00:00:01'],
      ['22:22:22:00:00:02', 'BB:BB:BB:00:00:80'],
    ])
    expect(data.map((f) => f.packet!.srcIp)).toEqual(['192.168.1.10', '203.0.113.5', '203.0.113.5'])
    expect(data.every((f) => f.packet!.dstIp === '198.51.100.80')).toBe(true)
    expect(data.map((f) => f.packet!.ttl)).toEqual([64, 63, 62])
    expect(r.natTable).toEqual([{ wan: '203.0.113.5:40001', lan: '192.168.1.10:50000' }])
    expect(r.delivered).toBe(true)
  })

  it('tanpa NAT: IP src tetap end-to-end', () => {
    const r = simulate(HOP_TOPOLOGY, 'H1', 'SRV', { ...opts, natOn: false })
    expect(r.frames.filter((f) => f.kind === 'data').every((f) => f.packet!.srcIp === '192.168.1.10')).toBe(true)
  })

  it('satu subnet: langsung ke MAC host tujuan, ga lewat router', () => {
    const r = simulate(HOP_TOPOLOGY, 'H1', 'H2', opts)
    const data = r.frames.filter((f) => f.kind === 'data')
    expect(data).toHaveLength(1)
    expect(data[0].dstMac).toBe('AA:AA:AA:00:00:11')
  })

  it('balasan lewat NAT diterjemahin balik ke IP privat', () => {
    const r = simulate(HOP_TOPOLOGY, 'H1', 'SRV', { ...opts, withReply: true })
    const reply = r.frames.filter((f) => f.kind === 'data' && f.leg === 'reply')
    expect(reply[0].packet!.dstIp).toBe('203.0.113.5')
    expect(reply.at(-1)!.packet).toMatchObject({ dstIp: '192.168.1.10', dstPort: 50000 })
    expect(r.delivered).toBe(true)
  })

  it('dari luar ke IP privat di belakang NAT: dibuang di R2', () => {
    const r = simulate(HOP_TOPOLOGY, 'H3', 'H1', opts)
    expect(r.delivered).toBe(false)
    const drop = r.frames.find((f) => f.kind === 'drop')!
    expect(drop.from).toBe('R2.g1')
  })

  it('ARP cache kosong: request broadcast + reply sebelum frame data pertama', () => {
    const r = simulate(HOP_TOPOLOGY, 'H1', 'SRV', { ...opts, arpEmpty: true })
    expect(r.frames.slice(0, 3).map((f) => f.kind)).toEqual(['arp-req', 'arp-rep', 'data'])
    expect(r.frames[0].dstMac).toBe('FF:FF:FF:FF:FF:FF')
    expect(r.frames.filter((f) => f.kind === 'arp-req')).toHaveLength(3)
  })
})
