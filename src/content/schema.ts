/**
 * Skema satu "node" konsep. Satu file MDX = satu node.
 * Node yang sama dipakai di Peta Layer dan Peta Journey (Day in the Life),
 * jadi isinya cukup ditulis sekali.
 */

export const LAYERS = [
  { id: 'app', name: 'Application', hint: 'HTTP, DNS, CDN, QUIC', bg: 'bg-l-app', short: 'App' },
  { id: 'transport', name: 'Transport', hint: 'UDP, TCP, socket', bg: 'bg-l-transport', short: 'Transport' },
  { id: 'network-data', name: 'Network · Data Plane', hint: 'IP, forwarding, DHCP, NAT', bg: 'bg-l-netdata', short: 'Network (data)' },
  { id: 'network-control', name: 'Network · Control Plane', hint: 'LS, DV, OSPF, BGP, SDN', bg: 'bg-l-netctrl', short: 'Network (control)' },
  { id: 'link', name: 'Link', hint: 'MAC, ARP, Ethernet, switch, VLAN', bg: 'bg-l-link', short: 'Link' },
  { id: 'physical', name: 'Physical & Dasar', hint: 'media, switching, delay, layering', bg: 'bg-l-phys', short: 'Physical' },
  { id: 'security', name: 'Security (lintas layer)', hint: 'kripto, TLS, IPsec, firewall', bg: 'bg-l-sec', short: 'Security' },
] as const

export type LayerId = (typeof LAYERS)[number]['id']
export type Exam = 'UTS' | 'UAS'

export interface NodeMeta {
  /** harus sama dengan nama file, mis. dhcp.mdx -> "dhcp" */
  id: string
  title: string
  layer: LayerId
  /** urutan kiri ke kanan di dalam lane layer-nya */
  order: number
  /** minggu slide Fasilkom, mis. ["W07"] */
  weeks: string[]
  exam: Exam[]
  /** satu kalimat, tampil di kartu node */
  summary: string
  /** posisi di alur Day in the Life (1, 2, 3, ...); kosong kalau bukan bagian alur */
  journey?: number
  /** node sebelum/sesudah di alur cerita */
  prev?: string
  next?: string
  related?: string[]
  /** id simulator di #/lab (mulai M3) */
  sim?: string
  /** rujukan: slide minggu + bab buku */
  refs?: string[]
}

export interface ConceptNode {
  meta: NodeMeta
  Content: (props: Record<string, unknown>) => unknown
}

const LAYER_IDS = new Set<string>(LAYERS.map((l) => l.id))

/** Cek konsistensi semua node. Mengembalikan daftar pesan error (kosong = aman). */
export function validateNodes(entries: { file: string; meta: NodeMeta | undefined }[]): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  for (const { file, meta } of entries) {
    if (!meta) {
      errors.push(`${file}: frontmatter kosong`)
      continue
    }
    const expected = file.replace(/^.*\//, '').replace(/\.mdx$/, '')
    if (meta.id !== expected) errors.push(`${file}: id "${meta.id}" harus "${expected}"`)
    if (ids.has(meta.id)) errors.push(`${file}: id "${meta.id}" dobel`)
    ids.add(meta.id)
    if (!LAYER_IDS.has(meta.layer)) errors.push(`${file}: layer "${meta.layer}" tidak dikenal`)
    if (!meta.title || !meta.summary) errors.push(`${file}: title/summary wajib`)
    if (typeof meta.order !== 'number') errors.push(`${file}: order wajib angka`)
    for (const e of meta.exam ?? []) if (e !== 'UTS' && e !== 'UAS') errors.push(`${file}: exam "${e}" tidak valid`)
  }
  const slots = new Map<string, string>()
  for (const { file, meta } of entries) {
    if (!meta) continue
    const slot = `${meta.layer}#${meta.order}`
    if (slots.has(slot)) errors.push(`${file}: order ${meta.order} di lane ${meta.layer} bentrok dengan ${slots.get(slot)}`)
    else slots.set(slot, meta.id)
    for (const ref of [meta.prev, meta.next, ...(meta.related ?? [])]) {
      if (ref && !ids.has(ref)) errors.push(`${file}: rujukan ke node "${ref}" tidak ada`)
    }
  }
  return errors
}
