import type { ComponentType } from 'react'
import { BgpSim } from './BgpSim'
import { CrcSim } from './CrcSim'
import { DijkstraDvSim } from './DijkstraDvSim'
import { HopByHopSim } from './HopByHopSim'
import { MultiSwitchSim } from './MultiSwitchSim'
import { RenoSim } from './RenoSim'
import { RsaSim } from './RsaSim'
import { VlsmSim } from './VlsmSim'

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
    summary: 'Ikuti frame lewat 4 switch: learn, flood, forward, filter. Bisa didahului ARP request/reply biar kelihatan ARP table ikut keisi.',
    weeks: ['W10'],
    Component: MultiSwitchSim,
  },
  {
    id: 'crc',
    title: 'CRC (pembagian XOR)',
    summary: 'Pembagian panjang XOR ala kertas buat hitung R, lalu cek di penerima. Klik bit buat bikin error dan lihat ketahuan atau lolos.',
    weeks: ['W10'],
    Component: CrcSim,
  },
  {
    id: 'bgp-policy',
    title: 'BGP policy',
    summary: 'Iklan UPDATE ronde demi ronde antar AS. Nyalain/matiin policy customer-provider-peer buat lihat kenapa provider ga mau jadi transit gratis.',
    weeks: ['W08'],
    Component: BgpSim,
  },
  {
    id: 'reno',
    title: 'TCP Reno / Tahoe trace',
    summary: 'Grafik cwnd dan ssthresh per ronde. Klik ronde buat pasang 3 dupACK atau timeout, lihat slow start, CA, dan fast recovery.',
    weeks: ['W05'],
    Component: RenoSim,
  },
  {
    id: 'vlsm',
    title: 'VLSM',
    summary: 'Masukin blok induk dan kebutuhan host, lihat alokasi terbesar dulu langkah demi langkah sampai tabel network/first/last/broadcast.',
    weeks: ['W06', 'W07'],
    Component: VlsmSim,
  },
  {
    id: 'rsa',
    title: 'RSA & notasi kripto',
    summary: 'Bikin kunci (n, z, e, d lewat Extended Euclid), enkripsi, dekripsi, dan tanda tangan pakai angka kecil. Plus contekan notasi K+ / K-.',
    weeks: ['W12'],
    Component: RsaSim,
  },
]

export const simById = new Map(SIMS.map((s) => [s.id, s]))
