/**
 * CRC: R = sisa pembagian D·2^r oleh G (aritmetika modulo 2 = XOR, tanpa carry/borrow).
 * G punya r+1 bit. Pengirim kirim <D,R>; penerima bagi <D,R> dengan G, sisa ≠ 0 → error.
 */

export interface CrcRow {
  /** posisi bit paling kiri jendela di dividend */
  pos: number
  /** jendela r+1 bit sebelum XOR */
  window: string
  /** pembagi yang dipakai: G kalau bit depan 1, nol semua kalau 0 */
  divisor: string
  /** hasil XOR (r+1 bit) */
  result: string
  /** bit hasil bagi (quotient) di langkah ini */
  qbit: '0' | '1'
}

export interface CrcResult {
  dividend: string
  rows: CrcRow[]
  quotient: string
  remainder: string
}

const xor = (a: string, b: string) => [...a].map((c, i) => (c === b[i] ? '0' : '1')).join('')

export function isBits(s: string) {
  return /^[01]+$/.test(s)
}

/** Bagi dividend dengan G pakai pembagian panjang modulo 2. */
export function mod2Divide(dividend: string, g: string): CrcResult {
  const r = g.length - 1
  const rows: CrcRow[] = []
  let cur = dividend.slice(0, g.length)
  let quotient = ''
  for (let pos = 0; pos + g.length <= dividend.length; pos++) {
    const lead = cur[0]
    const divisor = lead === '1' ? g : '0'.repeat(g.length)
    const result = xor(cur, divisor)
    rows.push({ pos, window: cur, divisor, result, qbit: lead as '0' | '1' })
    quotient += lead
    const nextBit = dividend[pos + g.length]
    cur = result.slice(1) + (nextBit ?? '')
  }
  const remainder = rows.length ? rows[rows.length - 1].result.slice(1) : dividend.padStart(r, '0').slice(-r)
  return { dividend, rows, quotient, remainder }
}

/** Sisi pengirim: hitung R untuk data D. */
export function crcSender(d: string, g: string): CrcResult & { r: number; codeword: string } {
  const r = g.length - 1
  const res = mod2Divide(d + '0'.repeat(r), g)
  return { ...res, r, codeword: d + res.remainder }
}

/** Sisi penerima: cek codeword (boleh udah dibalik beberapa bitnya). */
export function crcReceiver(codeword: string, g: string): CrcResult & { ok: boolean } {
  const res = mod2Divide(codeword, g)
  return { ...res, ok: /^0*$/.test(res.remainder) }
}

/** Balik bit di posisi tertentu (0 = paling kiri). */
export function flipBits(bits: string, positions: number[]): string {
  return [...bits].map((c, i) => (positions.includes(i) ? (c === '1' ? '0' : '1') : c)).join('')
}
