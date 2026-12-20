import { describe, expect, it } from 'vitest'
import { runBgp, BGP_TOPO } from './bgp'
import { crcReceiver, crcSender, flipBits } from './crc'
import { LAN3, runLan, type SwitchEvent } from './switching'

const swEvents = (steps: ReturnType<typeof runLan>['steps'], frame: number) =>
  steps.map((s) => s.event).filter((e): e is SwitchEvent => e.type === 'switch' && e.frame === frame)

describe('Multi-switch self-learning', () => {
  it('C → I di tabel kosong: flood di semua switch (sesuai kunci latihan)', () => {
    const r = runLan(LAN3, [{ src: 'C', dst: 'I' }], false)
    const ev = swEvents(r.steps, 0).map((e) => [e.sw, e.inPort, e.action, e.outPorts.join(',')])
    expect(ev).toEqual([
      ['S1', 3, 'flood', '1,2,4'],
      ['S4', 1, 'flood', '2,3'],
      ['S2', 4, 'flood', '1,2,3'],
      ['S3', 4, 'flood', '1,2,3'],
    ])
    const last = r.steps.at(-1)!.tables
    expect(last).toEqual({ S1: { C: 3 }, S2: { C: 4 }, S3: { C: 4 }, S4: { C: 1 } })
  })

  it('balasan I → C cuma di-forward lewat jalur yang udah dipelajari', () => {
    const r = runLan(LAN3, [{ src: 'C', dst: 'I' }, { src: 'I', dst: 'C' }], false)
    const ev = swEvents(r.steps, 1).map((e) => [e.sw, e.inPort, e.action, e.outPorts.join(',')])
    expect(ev).toEqual([
      ['S3', 3, 'forward', '4'],
      ['S4', 3, 'forward', '1'],
      ['S1', 4, 'forward', '3'],
    ])
    // S2 ga pernah lihat I
    expect(r.steps.at(-1)!.tables.S2).toEqual({ C: 4 })
  })

  it('host yang udah dikenal ga di-flood lagi', () => {
    // A dan B sama-sama di S1. Setelah S4 tahu A dan B ada di port 1, frame A→B yang nyasar ke S4 di-filter.
    const r = runLan(LAN3, [{ src: 'B', dst: 'D' }, { src: 'A', dst: 'B' }], false)
    const ab = swEvents(r.steps, 1)
    expect(ab.map((e) => e.action)).toEqual(['forward'])
    const r2 = runLan(LAN3, [{ src: 'A', dst: 'G' }, { src: 'B', dst: 'G' }, { src: 'G', dst: 'A' }], false)
    expect(swEvents(r2.steps, 2).map((e) => e.sw)).toEqual(['S3', 'S4', 'S1'])
  })

  it('pakai ARP: request di-flood ke semua, reply unicast, ARP table terisi', () => {
    const r = runLan(LAN3, [{ src: 'A', dst: 'E' }], true)
    expect(r.frames.map((f) => f.kind)).toEqual(['arp-req', 'arp-rep', 'data'])
    const req = swEvents(r.steps, 0)
    expect(req.every((e) => e.action === 'flood')).toBe(true)
    const rep = swEvents(r.steps, 1)
    expect(rep.every((e) => e.action === 'forward')).toBe(true)
    const arp = r.steps.at(-1)!.arp
    expect(arp.A[LAN3.hosts.E]).toBe('E')
    expect(arp.E[LAN3.hosts.A]).toBe('A')
  })
})

describe('CRC', () => {
  it('D = 101110, G = 1001 → R = 011', () => {
    const s = crcSender('101110', '1001')
    expect(s.remainder).toBe('011')
    expect(s.codeword).toBe('101110011')
    expect(crcReceiver(s.codeword, '1001').ok).toBe(true)
  })

  it('D = 110101, G = 1011 → R = 111, satu bit kebalik ketahuan', () => {
    const s = crcSender('110101', '1011')
    expect(s.remainder).toBe('111')
    const bad = crcReceiver(flipBits(s.codeword, [2]), '1011')
    expect(bad.ok).toBe(false)
  })

  it('error yang kebetulan kelipatan G lolos (keterbatasan CRC)', () => {
    const s = crcSender('110101', '1011')
    // XOR-in G sendiri di ujung codeword = nambah kelipatan G, ga ketahuan
    const pos = s.codeword.length - 4
    const corrupted = flipBits(s.codeword, [pos, pos + 2, pos + 3]) // 1011 di 4 bit terakhir
    expect(corrupted).not.toBe(s.codeword)
    expect(crcReceiver(corrupted, '1011').ok).toBe(true)
  })

  it('jumlah baris pembagian = panjang D', () => {
    expect(crcSender('101110', '1001').rows).toHaveLength(6)
  })
})

describe('BGP policy', () => {
  const findMsg = (rounds: ReturnType<typeof runBgp>, from: string, to: string) =>
    rounds.flatMap((r) => r.messages).filter((m) => m.from === from && m.to === to)

  it('tanpa policy: B nerusin rute peer A ke peer C, X (dual-homed) jadi transit', () => {
    const r = runBgp(BGP_TOPO, 'W', { policy: false })
    expect(findMsg(r, 'B', 'C').some((m) => m.path.join(' ') === 'B A W')).toBe(true)
    expect(findMsg(r, 'X', 'C').length).toBeGreaterThan(0)
  })

  it('dengan policy: peer ga dioper ke peer, customer ga ngiklanin rute provider', () => {
    const r = runBgp(BGP_TOPO, 'W', { policy: true })
    expect(findMsg(r, 'B', 'C')).toHaveLength(0)
    expect(findMsg(r, 'X', 'C')).toHaveLength(0)
    expect(findMsg(r, 'X', 'B')).toHaveLength(0)
    const best = r.at(-1)!.best
    expect(best.C?.path).toEqual(['A', 'W'])
    expect(best.Y?.path).toEqual(['C', 'A', 'W'])
    expect(best.X?.path).toEqual(['B', 'A', 'W']) // seri panjang, B < C alfabet
  })

  it('prefix punya customer X diiklanin ke semua (provider nyebarin rute customer)', () => {
    const r = runBgp(BGP_TOPO, 'X', { policy: true })
    const best = r.at(-1)!.best
    expect(best.A?.path.length).toBe(2)
    expect(best.W?.path).toEqual(['A', 'B', 'X'])
    expect(best.Y?.path).toEqual(['C', 'X'])
  })

  it('local pref ngalahin AS-PATH: C lebih milih rute lewat customer walau lebih panjang', () => {
    // W jadi customer C juga, tapi lewat jalur customer yang panjang: buat topologi kecil
    const topo = {
      ases: ['P', 'Q', 'R', 'Z'],
      links: [
        { a: 'P', b: 'Z', type: 'peer' as const },
        { a: 'P', b: 'Q', type: 'cp' as const },
        { a: 'Q', b: 'R', type: 'cp' as const },
        { a: 'R', b: 'Z', type: 'peer' as const },
      ],
      pos: {},
    }
    const r = runBgp(topo, 'Z', { policy: true })
    // P dapet Z langsung (peer, path pendek). Q customer P; R customer Q, R peer Z.
    // R ngiklanin rute Z (dari peer) cuma ke customer → ga ke Q. Jadi P cuma punya jalur peer.
    expect(r.at(-1)!.best.P?.path).toEqual(['Z'])
    const r2 = runBgp({ ...topo, links: topo.links.map((l) => (l.a === 'R' && l.b === 'Z' ? { a: 'R', b: 'Z', type: 'cp' as const } : l)) }, 'Z', {
      policy: true,
    })
    // sekarang Z customer R → R iklanin ke provider Q → Q ke provider P. P punya: peer Z (pendek) vs customer Q-R-Z (panjang)
    expect(r2.at(-1)!.best.P?.path).toEqual(['Q', 'R', 'Z'])
    expect(r2.at(-1)!.best.P?.rel).toBe('customer')
  })
})
