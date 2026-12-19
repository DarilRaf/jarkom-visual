/**
 * Data visual buat Peta Journey (A Day in the Life of a Web Request).
 * Isi penjelasan tetap di MDX. File ini cuma nyimpen "adegan": perangkat yang aktif,
 * jalur paket yang dianimasikan, isi header per layer, dan tabel yang lagi dipakai.
 */

export type DeviceId = 'laptop' | 'pc2' | 'switch' | 'router' | 'r1' | 'dns' | 'r2' | 'web'

export interface Device {
  id: DeviceId
  label: string
  sub: string
  x: number
  y: number
  kind: 'host' | 'switch' | 'router' | 'server'
}

export const DEVICES: Device[] = [
  { id: 'laptop', label: 'Laptop', sub: '192.168.1.10', x: 70, y: 230, kind: 'host' },
  { id: 'pc2', label: 'PC lain', sub: '192.168.1.11', x: 70, y: 80, kind: 'host' },
  { id: 'switch', label: 'Switch', sub: 'layer 2', x: 230, y: 155, kind: 'switch' },
  { id: 'router', label: 'Router rumah', sub: 'gateway · DHCP · NAT', x: 400, y: 155, kind: 'router' },
  { id: 'r1', label: 'R1 (ISP)', sub: 'AS 1', x: 580, y: 155, kind: 'router' },
  { id: 'dns', label: 'DNS server', sub: '8.8.8.8', x: 580, y: 280, kind: 'server' },
  { id: 'r2', label: 'R2', sub: 'AS 2', x: 760, y: 155, kind: 'router' },
  { id: 'web', label: 'Web server', sub: '93.184.216.34', x: 920, y: 155, kind: 'server' },
]

export const LINKS: [DeviceId, DeviceId][] = [
  ['laptop', 'switch'],
  ['pc2', 'switch'],
  ['switch', 'router'],
  ['router', 'r1'],
  ['r1', 'dns'],
  ['r1', 'r2'],
  ['r2', 'web'],
]

/** Kotak latar: LAN dan dua AS */
export const ZONES = [
  { label: 'LAN 192.168.1.0/24', x: 20, y: 30, w: 450, h: 290 },
  { label: 'AS 1 (ISP)', x: 500, y: 90, w: 160, h: 230 },
  { label: 'AS 2', x: 690, y: 90, w: 290, h: 130 },
]

export interface Header {
  layer: 'Application' | 'Transport' | 'Network' | 'Link'
  text: string
}

export interface SceneTable {
  title: string
  head: string[]
  rows: string[][]
  /** index baris yang disorot */
  highlight?: number
}

export interface Scene {
  /** tiap array = satu paket yang jalan (bisa lebih dari satu, mis. waktu flood) */
  paths: DeviceId[][]
  /** warna paket: data plane (kuning) atau control plane (ungu) */
  plane?: 'data' | 'control'
  active: DeviceId[]
  caption: string
  headers: Header[]
  table?: SceneTable
}

const ROUND_TRIP_WEB: DeviceId[] = ['laptop', 'switch', 'router', 'r1', 'r2', 'web', 'r2', 'r1', 'router', 'switch', 'laptop']

export const SCENES: Record<string, Scene> = {
  dhcp: {
    paths: [
      ['laptop', 'switch', 'router'],
      ['laptop', 'switch', 'pc2'],
    ],
    active: ['laptop', 'switch', 'router'],
    caption:
      'Laptop belum punya IP. DHCP Discover dikirim broadcast, switch nge-flood ke semua port, dan DHCP server di router yang jawab (Offer, Request, ACK).',
    headers: [
      { layer: 'Application', text: 'DHCP Discover' },
      { layer: 'Transport', text: 'UDP  68 → 67' },
      { layer: 'Network', text: '0.0.0.0 → 255.255.255.255' },
      { layer: 'Link', text: 'MAC laptop → FF:FF:FF:FF:FF:FF' },
    ],
  },
  switch: {
    paths: [['router', 'switch', 'laptop']],
    active: ['switch'],
    caption:
      'Dari frame Discover tadi, switch udah belajar MAC laptop ada di port 1. Jadi DHCP ACK dari router cuma dikirim ke port 1, ga di-flood lagi.',
    headers: [
      { layer: 'Application', text: 'DHCP ACK (IP, mask, gateway, DNS)' },
      { layer: 'Transport', text: 'UDP  67 → 68' },
      { layer: 'Network', text: '192.168.1.1 → 192.168.1.10' },
      { layer: 'Link', text: 'MAC router → MAC laptop' },
    ],
    table: {
      title: 'Switch table',
      head: ['MAC', 'Port', 'TTL'],
      rows: [
        ['AA:AA (laptop)', '1', '60 s'],
        ['CC:CC (router)', '3', '60 s'],
      ],
      highlight: 0,
    },
  },
  arp: {
    paths: [
      ['laptop', 'switch', 'router', 'switch', 'laptop'],
      ['laptop', 'switch', 'pc2'],
    ],
    active: ['laptop', 'switch', 'router'],
    caption:
      'Laptop tahu IP gateway (192.168.1.1) dari DHCP, tapi butuh MAC-nya. ARP query broadcast, router balas unicast.',
    headers: [
      { layer: 'Network', text: 'ARP: siapa punya 192.168.1.1?' },
      { layer: 'Link', text: 'MAC laptop → FF:FF:FF:FF:FF:FF' },
    ],
    table: {
      title: 'ARP table laptop',
      head: ['IP', 'MAC', 'TTL'],
      rows: [['192.168.1.1', 'CC:CC (router)', '20 min']],
      highlight: 0,
    },
  },
  dns: {
    paths: [['laptop', 'switch', 'router', 'r1', 'dns', 'r1', 'router', 'switch', 'laptop']],
    active: ['laptop', 'dns'],
    caption:
      'Browser butuh IP www.example.com. Query DNS dikirim ke DNS server dari DHCP, frame pertamanya ke MAC gateway hasil ARP.',
    headers: [
      { layer: 'Application', text: 'DNS query: A www.example.com' },
      { layer: 'Transport', text: 'UDP  5000 → 53' },
      { layer: 'Network', text: '192.168.1.10 → 8.8.8.8' },
      { layer: 'Link', text: 'MAC laptop → MAC router' },
    ],
  },
  nat: {
    paths: [['laptop', 'switch', 'router', 'r1']],
    active: ['router'],
    caption:
      'Sebelum keluar ke ISP, router NAT nukar IP:port privat laptop jadi IP publik router dan port baru, lalu nyatet di NAT table.',
    headers: [
      { layer: 'Transport', text: 'UDP  40001 → 53   (tadinya 5000)' },
      { layer: 'Network', text: '203.0.113.5 → 8.8.8.8   (tadinya 192.168.1.10)' },
      { layer: 'Link', text: 'MAC router (WAN) → MAC R1' },
    ],
    table: {
      title: 'NAT translation table',
      head: ['Sisi WAN', 'Sisi LAN'],
      rows: [['203.0.113.5 : 40001', '192.168.1.10 : 5000']],
      highlight: 0,
    },
  },
  'ip-forwarding': {
    paths: [['router', 'r1', 'r2', 'web']],
    active: ['r1', 'r2'],
    caption:
      'Di tiap router, IP tujuan dicocokkan ke forwarding table pakai longest prefix match. TTL berkurang, MAC diganti tiap hop, IP tetap.',
    headers: [
      { layer: 'Network', text: '203.0.113.5 → 93.184.216.34   TTL 63 → 62' },
      { layer: 'Link', text: 'MAC R1 → MAC R2   (baru tiap hop)' },
    ],
    table: {
      title: 'Forwarding table R1',
      head: ['Prefix', 'Interface'],
      rows: [
        ['93.184.0.0/16', 'eth1 (ke R2)'],
        ['93.184.216.0/24', 'eth1 (ke R2)'],
        ['8.8.8.0/24', 'eth2 (ke DNS)'],
        ['0.0.0.0/0', 'eth0'],
      ],
      highlight: 1,
    },
  },
  routing: {
    paths: [['r2', 'r1', 'router']],
    plane: 'control',
    active: ['r1', 'r2'],
    caption:
      'Forwarding table tadi diisi control plane. R2 ngiklanin prefix web server ke AS 1 lewat eBGP, lalu di dalam AS 1 jalurnya dihitung OSPF (Dijkstra).',
    headers: [{ layer: 'Application', text: 'BGP UPDATE: 93.184.216.0/24  AS-PATH: AS2  NEXT-HOP: R2' }],
  },
  'tcp-handshake': {
    paths: [ROUND_TRIP_WEB],
    active: ['laptop', 'web'],
    caption: 'Browser buka koneksi TCP ke port 443 web server: SYN, SYNACK, ACK.',
    headers: [
      { layer: 'Transport', text: 'TCP  50000 → 443   SYN  seq = x' },
      { layer: 'Network', text: '192.168.1.10 → 93.184.216.34' },
    ],
  },
  tls: {
    paths: [ROUND_TRIP_WEB],
    active: ['laptop', 'web'],
    caption:
      'Di atas TCP, TLS handshake: server kirim sertifikat, browser verifikasi pakai kunci publik CA, lalu keduanya nurunin kunci sesi simetris.',
    headers: [
      { layer: 'Application', text: 'TLS ClientHello / ServerHello + sertifikat' },
      { layer: 'Transport', text: 'TCP  50000 → 443' },
    ],
  },
  http: {
    paths: [ROUND_TRIP_WEB],
    active: ['laptop', 'web'],
    caption: 'Akhirnya: GET /index.html, dibalas 200 OK. Isinya dienkripsi TLS sepanjang jalan.',
    headers: [
      { layer: 'Application', text: 'GET /index.html HTTP/1.1   →   200 OK' },
      { layer: 'Transport', text: 'TCP  50000 → 443' },
      { layer: 'Network', text: '192.168.1.10 → 93.184.216.34' },
      { layer: 'Link', text: 'MAC laptop → MAC router' },
    ],
  },
}
