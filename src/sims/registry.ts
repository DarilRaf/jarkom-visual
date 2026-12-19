import type { ComponentType } from 'react'
import { DijkstraDvSim } from './DijkstraDvSim'
import { HopByHopSim } from './HopByHopSim'

export interface SimEntry {
  id: string
  title: string
  summary: string
  weeks: string[]
  /** null = belum dibikin (menyusul) */
  Component: ComponentType | null
}

export const SIMS: SimEntry[] = [
  {
    id: 'dijkstra-dv',
    title: 'Dijkstra vs Distance Vector',
    summary:
      'Tabel Dijkstra step demi step (format SCeLE: jarak,pred + tie-break alfabet) dan iterasi DV per node, termasuk count-to-infinity dan poisoned reverse.',
    weeks: ['W08'],
    Component: DijkstraDvSim,
  },
  {
    id: 'hop-by-hop',
    title: 'Hop-by-hop IP / MAC / NAT',
    summary: 'Ikuti paket dari host ke host: MAC ganti tiap link, TTL turun, IP diterjemahin NAT, plus ARP kalau cache kosong.',
    weeks: ['W06', 'W07', 'W10', 'W11'],
    Component: HopByHopSim,
  },
  {
    id: 'multi-switch',
    title: 'Multi-switch self-learning + ARP',
    summary: 'Flood vs forward di beberapa switch, isi switch table dan ARP table.',
    weeks: ['W10'],
    Component: null,
  },
  { id: 'crc', title: 'CRC (pembagian XOR)', summary: 'Hitung R dari D dan G langkah demi langkah.', weeks: ['W10'], Component: null },
  { id: 'bgp-policy', title: 'BGP policy', summary: 'Siapa ngiklanin rute ke siapa, dan rute mana yang dipilih.', weeks: ['W08'], Component: null },
  { id: 'rsa', title: 'RSA & notasi kripto', summary: 'Bikin kunci, enkripsi, dekripsi, dan tanda tangan pakai angka kecil.', weeks: ['W12'], Component: null },
]

export const simById = new Map(SIMS.map((s) => [s.id, s]))
