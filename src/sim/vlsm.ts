/**
 * VLSM: alokasi subnet dari blok induk, terbesar dulu.
 * Tiap subnet butuh host + 2 alamat (network + broadcast), dibulatkan ke pangkat 2.
 * Urut ukuran blok menurun; kalau sama, host lebih banyak duluan; kalau sama lagi, urutan input.
 * Alokasi berurutan dari alamat terkecil; network address harus kelipatan ukuran bloknya.
 */

export const ipToInt = (ip: string): number | undefined => {
  const parts = ip.trim().split('.')
  if (parts.length !== 4) return undefined
  let v = 0
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p) || Number(p) > 255) return undefined
    v = v * 256 + Number(p)
  }
  return v
}

export const intToIp = (v: number) => [24, 16, 8, 0].map((s) => Math.floor(v / 2 ** s) % 256).join('.')

export const maskOf = (prefix: number) => intToIp(prefix === 0 ? 0 : 2 ** 32 - 2 ** (32 - prefix))

export interface SubnetReq {
  name: string
  hosts: number
}

export interface SubnetAlloc extends SubnetReq {
  size: number
  prefix: number
  network: number
  broadcast: number
  first: number
  last: number
  /** alamat yang dilewati sebelum subnet ini karena harus kelipatan ukuran (biasanya 0 kalau urutannya benar) */
  skipped: number
}

export interface VlsmResult {
  base: number
  basePrefix: number
  allocs: SubnetAlloc[]
  failed: SubnetReq[]
  used: number
  total: number
  problems: string[]
}

/** blok terkecil (pangkat 2) yang muat host + 2 */
export function blockFor(hosts: number): { size: number; prefix: number } {
  let bits = 2
  while (2 ** bits - 2 < hosts) bits++
  return { size: 2 ** bits, prefix: 32 - bits }
}

export function parseCidr(cidr: string): { base: number; prefix: number } | undefined {
  const m = cidr.trim().match(/^([\d.]+)\/(\d{1,2})$/)
  if (!m) return undefined
  const ip = ipToInt(m[1])
  const prefix = Number(m[2])
  if (ip === undefined || prefix < 8 || prefix > 30) return undefined
  return { base: ip, prefix }
}

export function vlsm(cidr: string, reqs: SubnetReq[]): VlsmResult | undefined {
  const parsed = parseCidr(cidr)
  if (!parsed) return undefined
  const total = 2 ** (32 - parsed.prefix)
  const problems: string[] = []
  const base = parsed.base - (parsed.base % total)
  if (base !== parsed.base) problems.push(`${intToIp(parsed.base)} bukan network address /${parsed.prefix}, dibulatkan ke ${intToIp(base)}`)
  const sorted = reqs
    .map((r, i) => ({ ...r, i, ...blockFor(r.hosts) }))
    .sort((a, b) => b.size - a.size || b.hosts - a.hosts || a.i - b.i)
  const allocs: SubnetAlloc[] = []
  const failed: SubnetReq[] = []
  let cursor = base
  for (const r of sorted) {
    const aligned = Math.ceil((cursor - base) / r.size) * r.size + base
    if (aligned + r.size > base + total) {
      failed.push({ name: r.name, hosts: r.hosts })
      continue
    }
    allocs.push({
      name: r.name,
      hosts: r.hosts,
      size: r.size,
      prefix: r.prefix,
      network: aligned,
      broadcast: aligned + r.size - 1,
      first: aligned + 1,
      last: aligned + r.size - 2,
      skipped: aligned - cursor,
    })
    cursor = aligned + r.size
  }
  const used = allocs.reduce((s, a) => s + a.size, 0)
  return { base, basePrefix: parsed.prefix, allocs, failed, used, total, problems }
}
