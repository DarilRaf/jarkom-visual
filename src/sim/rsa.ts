/**
 * RSA dengan angka kecil, semua langkah dicatat biar bisa ditiru di kertas.
 * Pakai bigint supaya m^e ga overflow walau p, q sampai ratusan.
 */

export function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b]
  return a < 0n ? -a : a
}

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false
  for (let k = 2; k * k <= n; k++) if (n % k === 0) return false
  return true
}

export interface EuclidRow {
  /** r_{i-1} = q·r_i + r_{i+1}, plus koefisien s (dipakai buat invers) */
  a: bigint
  b: bigint
  q: bigint
  r: bigint
  /** t sehingga t·e ≡ r_i (mod z), dihitung jalan */
  t: bigint
}

/** Extended Euclid buat nyari d = e^-1 mod z. Mengembalikan baris pembagian dan d (atau undefined kalau ga coprime). */
export function modInverse(e: bigint, z: bigint): { rows: EuclidRow[]; d?: bigint } {
  const rows: EuclidRow[] = []
  let [a, b] = [z, e % z]
  let [t0, t1] = [0n, 1n]
  while (b !== 0n) {
    const q = a / b
    const r = a % b
    rows.push({ a, b, q, r, t: t1 })
    ;[a, b] = [b, r]
    ;[t0, t1] = [t1, t0 - q * t1]
  }
  if (a !== 1n) return { rows }
  const d = ((t0 % z) + z) % z
  return { rows, d }
}

export interface PowStep {
  bit: '0' | '1'
  /** nilai sebelum langkah ini */
  before: bigint
  squared: bigint
  after: bigint
}

/** Square-and-multiply dari bit paling kiri. base^exp mod n. */
export function modPow(base: bigint, exp: bigint, n: bigint): { steps: PowStep[]; result: bigint } {
  const steps: PowStep[] = []
  let acc = 1n
  const b = ((base % n) + n) % n
  for (const bit of exp.toString(2)) {
    const before = acc
    const squared = (acc * acc) % n
    acc = bit === '1' ? (squared * b) % n : squared
    steps.push({ bit: bit as '0' | '1', before, squared, after: acc })
  }
  return { steps, result: acc % n }
}

export interface RsaKeys {
  p: number
  q: number
  n: bigint
  z: bigint
  e: bigint
  d?: bigint
  euclid: EuclidRow[]
  problems: string[]
}

export function makeKeys(p: number, q: number, e: number): RsaKeys {
  const problems: string[] = []
  if (!isPrime(p)) problems.push(`p = ${p} bukan prima`)
  if (!isPrime(q)) problems.push(`q = ${q} bukan prima`)
  if (p === q) problems.push('p dan q harus beda')
  const n = BigInt(p) * BigInt(q)
  const z = BigInt(p - 1) * BigInt(q - 1)
  const E = BigInt(e)
  if (E <= 1n || E >= z) problems.push(`e harus di antara 1 dan z = ${z}`)
  else if (gcd(E, z) !== 1n) problems.push(`e = ${e} punya faktor sama dengan z = ${z} (gcd = ${gcd(E, z)}), jadi ga punya invers`)
  const inv = E > 1n && E < z ? modInverse(E, z) : { rows: [] }
  return { p, q, n, z, e: E, d: problems.length ? undefined : inv.d, euclid: inv.rows, problems }
}

/** e terkecil (≥ 3) yang coprime dengan z, buat saran. */
export function suggestE(z: bigint, limit = 12): number[] {
  const out: number[] = []
  for (let e = 3n; e < z && out.length < limit; e += 1n) if (gcd(e, z) === 1n) out.push(Number(e))
  return out
}
