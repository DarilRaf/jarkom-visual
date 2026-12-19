import type { Graph } from './graph'
import type { Topology } from './hop'

export interface GraphPreset {
  id: string
  name: string
  graph: Graph
  /** posisi node di kanvas 0..100 x 0..60 */
  pos: Record<string, [number, number]>
  source: string
  /** link yang biayanya diubah di skenario "link berubah" */
  change?: { a: string; b: string; cost: number }
  hint: string
}

export const GRAPH_PRESETS: GraphPreset[] = [
  {
    id: 'enam',
    name: 'Enam node (u–z)',
    source: 'u',
    graph: {
      nodes: ['u', 'v', 'w', 'x', 'y', 'z'],
      edges: [
        { a: 'u', b: 'v', cost: 2 },
        { a: 'u', b: 'x', cost: 1 },
        { a: 'u', b: 'w', cost: 5 },
        { a: 'v', b: 'x', cost: 2 },
        { a: 'v', b: 'w', cost: 3 },
        { a: 'x', b: 'w', cost: 3 },
        { a: 'x', b: 'y', cost: 1 },
        { a: 'w', b: 'y', cost: 1 },
        { a: 'w', b: 'z', cost: 5 },
        { a: 'y', b: 'z', cost: 2 },
      ],
    },
    pos: { u: [8, 30], v: [32, 8], w: [64, 8], x: [32, 52], y: [64, 52], z: [92, 30] },
    change: { a: 'x', b: 'y', cost: 9 },
    hint: 'Topologi klasik buat latihan Dijkstra dari u. Perhatikan seri D(v) = D(y) = 2.',
  },
  {
    id: 'segitiga',
    name: 'Segitiga x–y–z',
    source: 'x',
    graph: {
      nodes: ['x', 'y', 'z'],
      edges: [
        { a: 'x', b: 'y', cost: 2 },
        { a: 'y', b: 'z', cost: 1 },
        { a: 'x', b: 'z', cost: 7 },
      ],
    },
    pos: { x: [15, 50], y: [50, 8], z: [85, 50] },
    change: { a: 'x', b: 'y', cost: 1 },
    hint: 'Contoh paling kecil buat iterasi pertama DV: x ke z lebih murah lewat y (2+1) daripada link langsung (7).',
  },
  {
    id: 'count-to-infinity',
    name: 'Count-to-infinity',
    source: 'x',
    graph: {
      nodes: ['x', 'y', 'z'],
      edges: [
        { a: 'x', b: 'y', cost: 4 },
        { a: 'y', b: 'z', cost: 1 },
        { a: 'x', b: 'z', cost: 50 },
      ],
    },
    pos: { x: [15, 50], y: [50, 8], z: [85, 50] },
    change: { a: 'x', b: 'y', cost: 60 },
    hint: 'Naikin x–y jadi 60 terus lihat y dan z saling oper jarak ke x naik pelan-pelan. Nyalain poisoned reverse buat bandingin.',
  },
  {
    id: 'tujuh',
    name: 'Tujuh node (t–z)',
    source: 'x',
    graph: {
      nodes: ['t', 'u', 'v', 'w', 'x', 'y', 'z'],
      edges: [
        { a: 't', b: 'u', cost: 2 },
        { a: 't', b: 'v', cost: 4 },
        { a: 't', b: 'y', cost: 7 },
        { a: 'u', b: 'v', cost: 3 },
        { a: 'u', b: 'w', cost: 3 },
        { a: 'v', b: 'w', cost: 4 },
        { a: 'v', b: 'x', cost: 3 },
        { a: 'v', b: 'y', cost: 8 },
        { a: 'w', b: 'x', cost: 6 },
        { a: 'x', b: 'y', cost: 6 },
        { a: 'x', b: 'z', cost: 8 },
        { a: 'y', b: 'z', cost: 12 },
      ],
    },
    pos: { t: [8, 30], u: [30, 6], v: [36, 32], w: [62, 6], x: [70, 34], y: [40, 56], z: [94, 54] },
    change: { a: 'v', b: 'x', cost: 1 },
    hint: 'Graf lebih besar buatan sendiri, banyak seri. Cocok buat latihan aturan tie-break alfabet.',
  },
]

/**
 * Topologi hop-by-hop: LAN rumah (privat, di belakang NAT R1) → ISP (R2) → LAN server.
 * MAC ditulis pendek biar gampang dibaca.
 */
export const HOP_TOPOLOGY: Topology = {
  subnets: [
    { id: 'LAN-A', cidr: '192.168.1.0/24', switch: 'SW1' },
    { id: 'WAN', cidr: '203.0.113.0/24' },
    { id: 'LAN-B', cidr: '198.51.100.0/24', switch: 'SW2' },
  ],
  nics: [
    { id: 'H1', device: 'H1', ip: '192.168.1.10', mac: 'AA:AA:AA:00:00:10', prefix: 24, subnet: 'LAN-A' },
    { id: 'H2', device: 'H2', ip: '192.168.1.11', mac: 'AA:AA:AA:00:00:11', prefix: 24, subnet: 'LAN-A' },
    { id: 'R1.g0', device: 'R1', ip: '192.168.1.1', mac: '11:11:11:00:00:01', prefix: 24, subnet: 'LAN-A' },
    { id: 'R1.g1', device: 'R1', ip: '203.0.113.5', mac: '11:11:11:00:00:02', prefix: 24, subnet: 'WAN' },
    { id: 'R2.g0', device: 'R2', ip: '203.0.113.1', mac: '22:22:22:00:00:01', prefix: 24, subnet: 'WAN' },
    { id: 'R2.g1', device: 'R2', ip: '198.51.100.1', mac: '22:22:22:00:00:02', prefix: 24, subnet: 'LAN-B' },
    { id: 'H3', device: 'H3', ip: '198.51.100.20', mac: 'BB:BB:BB:00:00:20', prefix: 24, subnet: 'LAN-B' },
    { id: 'SRV', device: 'SRV', ip: '198.51.100.80', mac: 'BB:BB:BB:00:00:80', prefix: 24, subnet: 'LAN-B' },
  ],
  hosts: [
    { id: 'H1', nic: 'H1', gateway: '192.168.1.1' },
    { id: 'H2', nic: 'H2', gateway: '192.168.1.1' },
    { id: 'H3', nic: 'H3', gateway: '198.51.100.1' },
    { id: 'SRV', nic: 'SRV', gateway: '198.51.100.1' },
  ],
  routers: [
    {
      id: 'R1',
      ifaces: ['R1.g0', 'R1.g1'],
      nat: { inside: 'R1.g0', outside: 'R1.g1' },
      routes: [
        { dest: '192.168.1.0/24', via: null, iface: 'R1.g0' },
        { dest: '203.0.113.0/24', via: null, iface: 'R1.g1' },
        { dest: '0.0.0.0/0', via: '203.0.113.1', iface: 'R1.g1' },
      ],
    },
    {
      id: 'R2',
      ifaces: ['R2.g0', 'R2.g1'],
      routes: [
        { dest: '203.0.113.0/24', via: null, iface: 'R2.g0' },
        { dest: '198.51.100.0/24', via: null, iface: 'R2.g1' },
        { dest: '192.168.1.0/24', via: '203.0.113.5', iface: 'R2.g0', onlyWithoutNat: true },
      ],
    },
  ],
}
